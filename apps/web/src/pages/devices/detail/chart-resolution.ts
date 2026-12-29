import { DAY_MS, HOUR_MS } from "@mtt/domain/shared/duration";
import { parseWindowMs } from "@/lib/time";

// Mirrors the real backend's readings aggregation (meshtastic-things:
// common/influx_query.py ALLOWED_AGG = {mean, max, min, last, first, sum,
// count}) — only the three most useful for a value chart are exposed here.
export type ChartAgg = "mean" | "min" | "max";

export const CHART_AGG_OPTIONS: Array<{ value: ChartAgg; messageId: string; label: string }> = [
  { value: "mean", messageId: "page.devices.detail.chartResolution.aggMean", label: "Mean" },
  { value: "min", messageId: "page.devices.detail.chartResolution.aggMin", label: "Min" },
  { value: "max", messageId: "page.devices.detail.chartResolution.aggMax", label: "Max" },
];

type ResolutionOption = { value: string; messageId: string; label: string };

// `window` is InfluxDB's `every:` duration for aggregateWindow — the backend
// accepts ms/s/m/h/d/w/mo/y and enforces no minimum or bucket-count cap, so
// these bounds (MIN/MAX_POINTS below) are purely a client-side guardrail
// against asking for more points than a browser chart can usefully render.
const RESOLUTION_LADDER: Array<ResolutionOption> = [
  { value: "1m", messageId: "page.devices.detail.chartResolution.window1m", label: "1 minute" },
  { value: "5m", messageId: "page.devices.detail.chartResolution.window5m", label: "5 minutes" },
  { value: "15m", messageId: "page.devices.detail.chartResolution.window15m", label: "15 minutes" },
  { value: "30m", messageId: "page.devices.detail.chartResolution.window30m", label: "30 minutes" },
  { value: "1h", messageId: "page.devices.detail.chartResolution.window1h", label: "1 hour" },
  { value: "3h", messageId: "page.devices.detail.chartResolution.window3h", label: "3 hours" },
  { value: "6h", messageId: "page.devices.detail.chartResolution.window6h", label: "6 hours" },
  { value: "12h", messageId: "page.devices.detail.chartResolution.window12h", label: "12 hours" },
  { value: "1d", messageId: "page.devices.detail.chartResolution.window1d", label: "1 day" },
];

const bucketMs = (option: ResolutionOption) => parseWindowMs(option.value)!;

const MIN_POINTS = 3;
const MAX_POINTS = 1500;

export function availableResolutions(spanMs: number): Array<ResolutionOption> {
  return RESOLUTION_LADDER.filter((option) => {
    const points = spanMs / bucketMs(option);
    return points >= MIN_POINTS && points <= MAX_POINTS;
  });
}

/** The finest resolution that keeps a zoomed range under ~300 points, so a zoom shows more detail, not just fewer buckets. */
export function zoomResolution(spanMs: number): string | undefined {
  const options = availableResolutions(spanMs);
  return (options.find((option) => spanMs / bucketMs(option) <= 300) ?? options.at(-1))?.value;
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
