import { EChartsAreaChart } from "@mtt/ui/vendor/evilcharts/charts/echarts-area-chart";
import type { ChartConfig } from "@mtt/ui/vendor/evilcharts/charts/echarts-area-chart";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { OTHER_SERIES_COLOR, SERIES_COLORS } from "@/components/charts/series-colors";
import { useFormatters } from "@/hooks/use-formatters";
import type { TimeRange } from "@/lib/time";
import type { StackedTraffic } from "../model";
import { usePortName } from "../use-port-name";

/** Traffic over time, stacked by payload kind, so a peak shows what caused it. */
export function TrafficPlot({
  series,
  rows,
  timeRange,
  label,
  note,
  partialLast = false,
}: StackedTraffic & {
  /** What the time axis spans, however little of it has data. */
  timeRange: TimeRange;
  label: string;
  /** Said after the time in the tooltip. */
  note?: (time: string) => string | null;
  /** The last bucket is still filling: draw its segment dashed so a dip there doesn't read as a drop. */
  partialLast?: boolean;
}): ReactElement {
  const { formatMessage } = useIntl();
  const { formatAxisTime, formatValue, formatWhen } = useFormatters();
  const portName = usePortName();
  const other = formatMessage({ id: "common.other", defaultMessage: "other" });
  const config: ChartConfig = Object.fromEntries(
    series.map(({ key, name }, index) => {
      const color = name === null ? OTHER_SERIES_COLOR : (SERIES_COLORS[index] ?? OTHER_SERIES_COLOR);
      return [key, { label: name === null ? other : portName(name), colors: { light: [color], dark: [color] } }];
    }),
  );
  return (
    <EChartsAreaChart
      data={rows}
      config={config}
      xDataKey="time"
      label={label}
      stackType="stacked"
      className="h-64 w-full"
      curveType="monotone"
      animation={false}
      timeAxis={timeRange}
    >
      <EChartsAreaChart.Grid />
      <EChartsAreaChart.XAxis
        dataKey="time"
        tickFormatter={(value) => formatAxisTime(value, timeRange[1] - timeRange[0])}
      />
      <EChartsAreaChart.YAxis />
      <EChartsAreaChart.Tooltip
        labelFormatter={(value) => [formatWhen(value), note?.(value)].filter(Boolean).join(" · ")}
        valueFormatter={formatValue}
      />
      <EChartsAreaChart.Legend align="right" variant="horizontal-bar" hideable />
      {series.map(({ key }) => (
        <EChartsAreaChart.Area
          key={key}
          dataKey={key}
          variant="solid"
          strokeVariant="solid"
          strokeWidth={1.5}
          enableBufferLine={partialLast}
        />
      ))}
    </EChartsAreaChart>
  );
}
