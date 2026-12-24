import type { Point } from "@mtt/contracts";
import { EChartsAreaChart } from "@mtt/ui/vendor/evilcharts/charts/echarts-area-chart";
import type { ChartConfig } from "@mtt/ui/vendor/evilcharts/charts/echarts-area-chart";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { fillTimeGaps } from "@/components/series/fill-gaps";
import { axisReach } from "@/components/series/value-limits";
import type { ValueLimits } from "@/components/series/value-limits";
import { StatusCopy } from "@/components/status-copy";
import { useFormatters } from "@/hooks/use-formatters";
import { asNumber, timeSpanMs } from "@/lib/format";

// A computed channel takes the purple of its "Computed" chip; the token follows the theme.
const COMPUTED_COLOR = "var(--color-status-purple-text)";

function seriesConfig(label: string, computed: boolean): ChartConfig {
  const color = computed ? COMPUTED_COLOR : "var(--oa-primary)";
  return {
    value: {
      label,
      colors: { light: [color], dark: [color] },
    },
  };
}

export function SeriesPlot({
  points,
  seriesLabel,
  windowMs,
  unit,
  computed = false,
  className = "h-52 w-full",
  legend = true,
  fitY = false,
  partialLast = false,
  limits,
  onZoom,
}: {
  points: Array<Point>;
  seriesLabel: string;
  windowMs?: number | null;
  /** Shown after each value in the tooltip. */
  unit?: string | null;
  /** A channel a blueprint derives: drawn in the purple of the "Computed" chip. */
  computed?: boolean;
  className?: string;
  legend?: boolean;
  /** Fit the y axis to the data instead of anchoring it at zero. */
  fitY?: boolean;
  /** The last bucket is still filling: draw its segment dashed so a dip there doesn't read as a drop. */
  partialLast?: boolean;
  /** The valid range: each end is a dashed line, once the axis reaches it. */
  limits?: ValueLimits;
  /** A drag across the plot picks the times it spans. */
  onZoom?: (from: string, to: string) => void;
}): ReactElement {
  const { formatMessage } = useIntl();
  const { formatAxisTime, formatValue, formatWhen } = useFormatters();
  // Keep null-valued buckets (missing data within the aggregation window) instead
  // of dropping them, and reinsert buckets the API omitted entirely: the chart's
  // x-axis spaces points by array index, so either one collapses real time gaps
  // down to zero width.
  const raw = points.map((p) => ({ time: p.time, value: asNumber(p.value) }));
  const data = fillTimeGaps(raw, windowMs ?? null);
  const numericCount = data.reduce((n, row) => n + (row.value === null ? 0 : 1), 0);
  if (numericCount < 2) {
    return (
      <StatusCopy>
        {formatMessage({
          id: "component.seriesPlot.few",
          defaultMessage: "Need at least two numeric points to draw this channel.",
        })}
      </StatusCopy>
    );
  }
  const reach = limits
    ? axisReach(
        data.flatMap((row) => (row.value === null ? [] : [row.value])),
        limits,
      )
    : {};

  return (
    <EChartsAreaChart
      data={data}
      config={seriesConfig(seriesLabel, computed)}
      xDataKey="time"
      className={className}
      curveType="monotone"
      animation={false}
      onRangeSelect={
        onZoom ? ({ startIndex, endIndex }) => onZoom(data[startIndex]!.time, data[endIndex]!.time) : undefined
      }
    >
      <EChartsAreaChart.Grid />
      <EChartsAreaChart.XAxis dataKey="time" tickFormatter={(value) => formatAxisTime(value, timeSpanMs(data))} />
      <EChartsAreaChart.YAxis
        scale={fitY}
        min={reach.min}
        max={reach.max}
        referenceLines={limits ? [limits.min, limits.max].filter((limit) => limit !== null) : undefined}
      />
      <EChartsAreaChart.Tooltip
        labelFormatter={(value) => formatWhen(value)}
        valueFormatter={(value) => `${formatValue(value)}${unit ? ` ${unit}` : ""}`}
      />
      {legend ? <EChartsAreaChart.Legend align="right" variant="horizontal-bar" /> : null}
      <EChartsAreaChart.Area
        enableBufferLine={partialLast}
        dataKey="value"
        variant="gradient"
        strokeVariant="solid"
        strokeWidth={2}
      >
        <EChartsAreaChart.ActiveDot variant="colored-border" />
      </EChartsAreaChart.Area>
    </EChartsAreaChart>
  );
}
