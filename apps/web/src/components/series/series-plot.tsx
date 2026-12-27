import type { Point } from "@mtt/contracts";
import { EChartsAreaChart } from "@mtt/ui/vendor/evilcharts/charts/echarts-area-chart";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { drawable, seriesConfig, seriesRows, useSeriesTooltip } from "@/components/series/series-data";
import { axisReach } from "@/components/series/value-limits";
import type { ValueLimits } from "@/components/series/value-limits";
import { StatusCopy } from "@/components/status-copy";
import { useFormatters } from "@/hooks/use-formatters";
import { timeSpanMs } from "@/lib/format";

// A computed channel takes the purple of its "Computed" chip; the token follows the theme.
const COMPUTED_COLOR = "var(--color-status-purple-text)";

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
  note,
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
  /** Said after the time in the tooltip. */
  note?: (time: string) => string | null;
}): ReactElement {
  const { formatMessage } = useIntl();
  const { formatAxisTime } = useFormatters();
  const tooltip = useSeriesTooltip(unit, note);
  const data = seriesRows(points, windowMs);
  if (!drawable(data)) {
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
      config={seriesConfig(seriesLabel, computed ? COMPUTED_COLOR : "var(--oa-primary)")}
      xDataKey="time"
      label={seriesLabel}
      className={className}
      curveType="monotone"
      animation={false}
      timeAxis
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
      <EChartsAreaChart.Tooltip {...tooltip} />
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
