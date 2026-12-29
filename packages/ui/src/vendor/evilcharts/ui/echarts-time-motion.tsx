// Not upstream. ECharts pairs a line's points by index and jumps when they travel far, so a time chart
// that changes range moves here instead: old and new line drawn through the same instants, both scales
// on one clock, always starting from what is on screen.
import { cubicBezier } from "motion/react";

type Row = Record<string, unknown>;
type Range = [number, number];

/** An axis label with its gridline, and how much of it shows. */
export type Tick = { value: number; text: string; opacity: number };

/** What a time chart shows: its rows, the instant of each, both scales and their ticks, and how much of each series. */
export type TimeView = {
  rows: Row[];
  times: number[];
  x: Range;
  y: Range;
  xTicks: Tick[];
  yTicks: Tick[];
  plot: [left: number, top: number, right: number, bottom: number]; // in pixels
  shown: Record<string, number>; // 0 hidden, 1 shown
};

export type TimeMotion = { from: TimeView; to: TimeView; startedAt: number; duration: number };

const TRAVEL_DURATION = 480;
const SMALL_DURATION = 360; // small charts move less, so they take less
const SMALL_HEIGHT = 120;
const travelEase = cubicBezier(0.65, 0, 0.25, 1);

export const travelDuration = (height: number) => (height < SMALL_HEIGHT ? SMALL_DURATION : TRAVEL_DURATION);

const numeric = (raw: unknown) => (raw === null || raw === undefined ? null : Number(raw) || 0);

// The last index at or before `time`, for a `time` inside the range.
function indexBefore(times: number[], time: number): number {
  let low = 0;
  let high = times.length - 1;
  while (low < high) {
    const middle = Math.ceil((low + high) / 2);
    if (times[middle]! <= time) low = middle;
    else high = middle - 1;
  }
  return low;
}

/**
 * Local midnights, evenly spaced, back from the last one in the range; none while `room` holds one for every day.
 * ECharts restarts its count each month, which bunches the ticks around the 1st.
 */
export function dayTicks([start, end]: Range, room: number): number[] {
  const step = Math.ceil((end - start) / 86_400_000 / Math.max(room, 1));
  const day = new Date(end);
  day.setHours(0, 0, 0, 0);
  const ticks: number[] = [];
  for (; step > 1 && day.getTime() >= start; day.setDate(day.getDate() - step)) ticks.unshift(day.getTime());
  return ticks;
}

/** The last value of each stretch between gaps shorter than `minSpan`, too short for its line to be seen; null elsewhere. */
export function loneValues(values: (number | null)[], times: number[], minSpan: number): (number | null)[] {
  let start = 0;
  return values.map((value, i) => {
    if (value === null) return null;
    if (i === 0 || values[i - 1] === null) start = i;
    const ends = i === values.length - 1 || values[i + 1] === null;
    return ends && times[i]! - times[start]! < minSpan ? value : null;
  });
}

/** The row nearest to an instant. */
export function nearestIndex(times: number[], time: number): number {
  const before = indexBefore(times, time);
  const next = times[before + 1];
  return next !== undefined && next - time < time - times[before]! ? before + 1 : before;
}

// The line's height at an instant: null inside a gap, undefined where this view has no data.
function valueAt({ rows, times }: TimeView, key: string, time: number): number | null | undefined {
  if (!times.length || time < times[0]! || time > times.at(-1)!) return undefined;
  const index = indexBefore(times, time);
  const value = numeric(rows[index]![key]);
  if (times[index] === time) return value;
  const next = numeric(rows[index + 1]![key]);
  if (value === null || next === null) return null;
  return value + ((next - value) * (time - times[index]!)) / (times[index + 1]! - times[index]!);
}

const mix = (from: number, to: number, share: number) => from + (to - from) * share;
const mixRange = (from: Range, to: Range, share: number): Range => [
  mix(from[0], to[0], share),
  mix(from[1], to[1], share),
];

const clamp = (value: number) => Math.min(Math.max(value, 0), 1);

// Old ticks are gone by the middle of the move and new ones come in from its first quarter.
const LEFT_BY = 0.5;
const ARRIVES_FROM = 0.25;
const ARRIVED_BY = 0.85;
// A tick that crosses the end of the scale fades over this share of it instead of popping there.
const EDGE = 0.04;

type Scale = { ticks: Tick[]; range: Range };

const holds = ([start, end]: Range, value: number) => value >= start && value <= end;

// A value label has room to wait at the end of its scale while it fades; a time label does not, so it fades inside.
function mixTicks(from: Scale, to: Scale, [start, end]: Range, progress: number, waitsOutside: boolean): Tick[] {
  const leaving = 1 - travelEase(clamp(progress / LEFT_BY));
  const arriving = travelEase(clamp((progress - ARRIVES_FROM) / (ARRIVED_BY - ARRIVES_FROM)));
  const ticks = new Map(from.ticks.map((tick) => [tick.value, { ...tick, opacity: tick.opacity * leaving }]));
  for (const tick of to.ticks) {
    const old = from.ticks.find(({ value }) => value === tick.value);
    const stays = old?.text === tick.text;
    const opacity = stays ? mix(old.opacity, 1, clamp(progress)) : arriving;
    // The same tick saying something else shows its old text until the new one is the stronger.
    if (stays || opacity >= (ticks.get(tick.value)?.opacity ?? 0)) ticks.set(tick.value, { ...tick, opacity });
  }
  return [...ticks.values()]
    .map((tick) => {
      if (holds(from.range, tick.value) && holds(to.range, tick.value)) return tick;
      const room = Math.min(tick.value - start, end - tick.value) / (end - start || 1) / EDGE;
      const near = waitsOutside ? clamp(1 + room) : room < 0 ? 0 : mix(clamp(room), 1, clamp(progress));
      return { ...tick, opacity: tick.opacity * near };
    })
    .filter(({ opacity }) => opacity > 0)
    .sort((a, b) => a.value - b.value);
}

/** The chart on its way from one view to another at `now`: every instant of both, in place. */
export function viewAt({ from, to, startedAt, duration }: TimeMotion, now: number, keys: string[]): TimeView {
  const progress = duration ? (now - startedAt) / duration : 1;
  if (progress >= 1) return to;
  const share = travelEase(Math.max(progress, 0));
  const times = [...new Set([...from.times, ...to.times])].sort((a, b) => a - b);
  const rows = times.map((time) => {
    const row: Row = {};
    for (const key of keys) {
      const before = valueAt(from, key, time);
      const after = valueAt(to, key, time);
      // A gap in the new data opens at once; where only one side has a value, the line keeps it.
      if (after === null) row[key] = null;
      else if (after === undefined) row[key] = before ?? null;
      else row[key] = typeof before === "number" ? mix(before, after, share) : after;
    }
    return row;
  });
  const x = mixRange(from.x, to.x, share);
  const y = mixRange(from.y, to.y, share);
  const ticks = (axis: "x" | "y", range: Range) =>
    mixTicks(
      { ticks: from[`${axis}Ticks`], range: from[axis] },
      { ticks: to[`${axis}Ticks`], range: to[axis] },
      range,
      progress,
      axis === "y",
    );
  return {
    rows,
    times,
    x,
    y,
    xTicks: ticks("x", x),
    yTicks: ticks("y", y),
    plot: from.plot.map((edge, i) => mix(edge, to.plot[i]!, share)) as TimeView["plot"],
    shown: Object.fromEntries(keys.map((key) => [key, mix(from.shown[key] ?? 1, to.shown[key] ?? 1, share)])),
  };
}

/** Whether two views draw the same data over the same time, however many times React rebuilt the rows. */
export function sameData(a: TimeView, b: TimeView, keys: string[]): boolean {
  return (
    a.times.length === b.times.length &&
    a.x.every((edge, i) => edge === b.x[i]) &&
    keys.every((key) => a.shown[key] === b.shown[key]) &&
    a.times.every(
      (time, i) => time === b.times[i] && keys.every((key) => numeric(a.rows[i]![key]) === numeric(b.rows[i]![key])),
    )
  );
}
