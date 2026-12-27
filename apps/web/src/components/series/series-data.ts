import type { Point } from "@mtt/contracts";
import type { ChartConfig } from "@mtt/ui/vendor/evilcharts/charts/echarts-area-chart";
import { fillTimeGaps } from "@/components/series/fill-gaps";
import type { TimedValue } from "@/components/series/fill-gaps";
import { useFormatters } from "@/hooks/use-formatters";
import { asNumber } from "@/lib/format";

/**
 * The points as chart rows. Null-valued buckets (missing data within the aggregation window) are kept, and
 * buckets the API omitted entirely are reinserted: a missing one is a gap in the line, not a straight stroke.
 */
export function seriesRows(points: Array<Point>, windowMs: number | null | undefined): Array<TimedValue> {
  return fillTimeGaps(
    points.map((point) => ({ time: point.time, value: asNumber(point.value) })),
    windowMs ?? null,
  );
}

/** A line needs two numeric points. */
export function drawable(rows: Array<TimedValue>): boolean {
  return rows.filter((row) => row.value !== null).length >= 2;
}

export function seriesConfig(label: string, color: string): ChartConfig {
  return { value: { label, colors: { light: [color], dark: [color] } } };
}

/** The tooltip of a series chart: the time and what `note` says of it, then each value with its unit. */
export function useSeriesTooltip(unit: string | null | undefined, note?: (time: string) => string | null) {
  const { formatValue, formatWhen } = useFormatters();
  return {
    labelFormatter: (value: string) => [formatWhen(value), note?.(value)].filter(Boolean).join(" · "),
    valueFormatter: (value: number) => `${formatValue(value)}${unit ? ` ${unit}` : ""}`,
  };
}
