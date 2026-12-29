import { dayTicks, loneValues, nearestIndex, sameData, viewAt } from "@mtt/ui/vendor/evilcharts/ui/echarts-time-motion";
import type { Tick, TimeView } from "@mtt/ui/vendor/evilcharts/ui/echarts-time-motion";
import { describe, expect, it } from "vitest";
import { keepWhileLoading } from "@/lib/keep-while-loading";

const view = (points: Array<[number, number | null]>, y: [number, number], xTicks: Array<Tick> = []): TimeView => ({
  rows: points.map(([, v]) => ({ v })),
  times: points.map(([t]) => t),
  x: [points[0]![0], points.at(-1)![0]],
  y,
  xTicks,
  yTicks: [],
  plot: [0, 0, 100, 100],
  shown: { v: 1 },
});
const tick = (value: number, text: string): Tick => ({ value, text, opacity: 1 });
const lineAt = ({ rows, times }: TimeView) => times.map((t, i) => [t, rows[i]!.v]);

// The last day in detail, then the week it belongs to.
const day = view(
  [
    [60, 10],
    [70, 20],
    [80, 30],
  ],
  [0, 40],
);
const week = view(
  [
    [0, 100],
    [40, null],
    [60, 50],
    [80, 90],
  ],
  [0, 120],
);
const travel = { from: day, to: week, startedAt: 1000, duration: 400 };

describe("viewAt", () => {
  it("leaves from exactly what was drawn and lands on the new data itself", () => {
    const start = viewAt(travel, 1000, ["v"]);
    expect(lineAt(start).slice(-3)).toEqual([
      [60, 10],
      [70, 20],
      [80, 30],
    ]);
    expect([start.x, start.y]).toEqual([day.x, day.y]);
    expect(viewAt(travel, 1400, ["v"])).toBe(week);
  });

  it("moves shared instants between both values and keeps the new data's gap open", () => {
    const middle = new Map(lineAt(viewAt(travel, 1200, ["v"])) as Array<[number, number | null]>);
    expect(middle.get(40)).toBeNull();
    expect(middle.get(0)).toBe(100);
    expect(middle.get(60)).toBeGreaterThan(10);
    expect(middle.get(60)).toBeLessThan(50);
    expect(middle.get(70)).toBeGreaterThan(20);
    expect(middle.get(70)).toBeLessThan(70);
  });

  it("starts an interrupted move from the frame on screen", () => {
    const shown = viewAt(travel, 1200, ["v"]);
    const back = viewAt({ from: shown, to: day, startedAt: 1200, duration: 400 }, 1200, ["v"]);
    expect(lineAt(back)).toEqual(lineAt(shown));
    expect(back.y).toEqual(shown.y);
  });

  it("fades out the ticks only one side has, and keeps the shared ones", () => {
    const from = view(
      [
        [0, 1],
        [100, 1],
      ],
      [0, 1],
      [tick(0, "0"), tick(30, "30"), tick(60, "Mon")],
    );
    const to = view(
      [
        [0, 1],
        [100, 1],
      ],
      [0, 1],
      [tick(0, "0"), tick(60, "1 Jun"), tick(90, "90")],
    );
    const at = (now: number) => viewAt({ from, to, startedAt: 0, duration: 100 }, now, ["v"]).xTicks;
    const texts = (now: number) => at(now).map((t) => t.text);
    expect(at(0)).toEqual(from.xTicks);
    // The old text of a tick leaves before the new one shows; they are never drawn together.
    expect(texts(20)).toEqual(["0", "30", "Mon"]);
    expect(texts(60)).toEqual(["0", "1 Jun", "90"]);
    const [shared, , arriving] = at(60);
    expect(shared!.opacity).toBe(1);
    expect(arriving!.opacity).toBeGreaterThan(0);
    expect(arriving!.opacity).toBeLessThan(1);
  });

  it("lets a hidden series go gradually", () => {
    const to = { ...day, shown: { v: 0 } };
    expect(sameData(day, to, ["v"])).toBe(false);
    const { shown } = viewAt({ from: day, to, startedAt: 0, duration: 100 }, 50, ["v"]);
    expect(shown.v).toBeGreaterThan(0);
    expect(shown.v).toBeLessThan(1);
  });
});

it("tells rebuilt rows from new data", () => {
  expect(sameData(day, view(lineAt(day) as Array<[number, number]>, [0, 99]), ["v"])).toBe(true);
  expect(sameData(day, week, ["v"])).toBe(false);
  expect(sameData(day, { ...day, x: [0, 80] }, ["v"])).toBe(false);
});

it("spaces day ticks evenly across a month's end, and leaves shorter spans to ECharts", () => {
  const at = (month: number, date: number, hour = 0) => new Date(2026, month, date, hour).getTime();
  expect(dayTicks([at(10, 27, 18), at(11, 27, 18)], 8)).toEqual([
    at(10, 29),
    ...[3, 7, 11, 15, 19, 23, 27].map((date) => at(11, date)),
  ]);
  expect(dayTicks([at(11, 20), at(11, 27)], 8)).toEqual([]);
});

it("finds the row nearest to an instant, clamped to the ends", () => {
  expect([-5, 19, 21, 55, 999].map((time) => nearestIndex(week.times, time))).toEqual([0, 0, 1, 2, 3]);
});

it("keeps figures for another range of the same resource only", () => {
  const keep = keepWhileLoading<string>(["/readings/devices/a/traffic", { range: "7d" }]);
  expect(keep("figures", { queryKey: ["/readings/devices/a/traffic", { range: "24h" }] })).toBe("figures");
  expect(keep("figures", { queryKey: ["/readings/devices/b/traffic", { range: "7d" }] })).toBeUndefined();
});

describe("loneValues", () => {
  it("marks a value between gaps and the end of a stretch too short to see, not a visible line", () => {
    const values = [1, null, 2, 3, null, 4, 5, 6];
    expect(loneValues(values, [0, 10, 20, 21, 30, 40, 50, 60], 5)).toEqual([1, null, null, 3, null, null, null, null]);
  });
});
