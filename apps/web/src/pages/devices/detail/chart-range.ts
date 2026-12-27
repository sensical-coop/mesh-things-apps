import { DAY_MS, HOUR_MS } from "@mtt/domain/shared/duration";
import { parseWindowMs } from "@/lib/time";

/** A preset is named by its `start`; its label is looked up from `CHART_RANGE_PRESETS`. */
type CustomChartRange = { kind: "custom"; label: string; start: string; stop: string; spanMs: number };

export type DeviceChartRange = { kind: "preset"; start: string; spanMs: number } | CustomChartRange;

export const CHART_RANGE_PRESETS = [
  { label: "Last hour", messageId: "page.devices.detail.chartRange.last1h", start: "-1h" },
  { label: "Last 6 hours", messageId: "page.devices.detail.chartRange.last6h", start: "-6h" },
  { label: "Last 24 hours", messageId: "page.devices.detail.chartRange.last24h", start: "-24h" },
  { label: "Last 7 days", messageId: "page.devices.detail.chartRange.last7d", start: "-7d" },
  { label: "Last 30 days", messageId: "page.devices.detail.chartRange.last30d", start: "-30d" },
] as const;

export function presetRange(start: string): DeviceChartRange {
  return { kind: "preset", start, spanMs: parseWindowMs(start.slice(1))! };
}

export function defaultChartRange(): DeviceChartRange {
  return presetRange("-24h");
}

export function chartRangeQuery(range: DeviceChartRange): {
  start: string;
  stop?: string;
} {
  if (range.kind === "preset") {
    return { start: range.start };
  }
  return { start: range.start, stop: range.stop };
}

// The resolution picker's starting point for a span: "1m" up to an hour, "5m" up to 6 hours,
// "1h" up to 2 days, "6h" up to 14, else "1d". The user may then widen or narrow it.
export function windowForSpanMs(spanMs: number): string {
  if (spanMs <= HOUR_MS) {
    return "1m";
  }
  if (spanMs <= 6 * HOUR_MS) {
    return "5m";
  }
  if (spanMs <= 2 * DAY_MS) {
    return "1h";
  }
  if (spanMs <= 14 * DAY_MS) {
    return "6h";
  }
  return "1d";
}

export function formatCustomRangeLabel(start: Date, end: Date, locale?: string): string {
  return new Intl.DateTimeFormat(locale, { dateStyle: "medium" }).formatRange(start, end);
}

/** Calendar days from first to last, both included. */
export function countDays(first: Date, last: Date): number {
  const day = (date: Date) => Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / DAY_MS;
  return day(last) - day(first) + 1;
}

/** The zone the picked days are counted in, with its offset on that day: `GMT+1 · Madrid`. */
export function localZoneLabel(at: Date, locale?: string): string {
  const format = new Intl.DateTimeFormat(locale, { timeZoneName: "shortOffset" });
  const offset = format.formatToParts(at).find((part) => part.type === "timeZoneName")?.value ?? "";
  const [, ...place] = format.resolvedOptions().timeZone.split("/");
  return place.length ? `${offset} · ${place.at(-1)!.replaceAll("_", " ")}` : offset;
}

function customRangeFromDates(from: Date, to: Date, locale?: string): CustomChartRange {
  const start = from.getTime() <= to.getTime() ? from : to;
  const end = from.getTime() <= to.getTime() ? to : from;
  return {
    kind: "custom",
    label: formatCustomRangeLabel(start, end, locale),
    start: start.toISOString(),
    stop: end.toISOString(),
    spanMs: Math.max(end.getTime() - start.getTime(), 0),
  };
}

/** Whole days picked on the calendar: the first day's midnight to the end of the last, never past now. */
export function customRangeFromDays(first: Date, last: Date, now: Date, locale?: string): DeviceChartRange {
  const [a, b] = first <= last ? [first, last] : [last, first];
  const start = new Date(a.getFullYear(), a.getMonth(), a.getDate());
  const end = new Date(Math.min(new Date(b.getFullYear(), b.getMonth(), b.getDate() + 1).getTime(), now.getTime()));
  return { ...customRangeFromDates(start, end, locale), label: formatCustomRangeLabel(start, b, locale) };
}

export function customRangeSelection(range: DeviceChartRange): { from: Date; to: Date } | undefined {
  if (range.kind !== "custom") {
    return undefined;
  }
  // `stop` is exclusive: a range ending at midnight covers the day before it.
  return { from: new Date(range.start), to: new Date(Date.parse(range.stop) - 1) };
}

// The shortest zoom: fifteen one-minute buckets.
const MIN_ZOOM_MS = 15 * 60_000;

// A zoom is often inside one day, so its label carries the times the day-level custom label drops.
function zoomedRange(start: number, end: number, locale?: string): DeviceChartRange {
  const format = new Intl.DateTimeFormat(locale, {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
  return { ...customRangeFromDates(new Date(start), new Date(end), locale), label: format.formatRange(start, end) };
}

/** A drag-to-zoom selection as a custom range, widened around its middle to at least 15 minutes. */
export function zoomInRange(from: Date, to: Date, locale?: string): DeviceChartRange {
  const middle = (from.getTime() + to.getTime()) / 2;
  const half = Math.max(Math.abs(to.getTime() - from.getTime()), MIN_ZOOM_MS) / 2;
  return zoomedRange(middle - half, middle + half, locale);
}

/** Twice the span around the same middle, slid back so it never ends past `now`. */
export function zoomOutRange(range: DeviceChartRange, now: Date, locale?: string): DeviceChartRange {
  const stop = range.kind === "custom" ? new Date(range.stop).getTime() : now.getTime();
  const end = Math.min(stop + range.spanMs / 2, now.getTime());
  return zoomedRange(end - range.spanMs * 2, end, locale);
}
