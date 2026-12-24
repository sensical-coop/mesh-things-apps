import type { MeshTraffic } from "@mtt/contracts";
import { EChartsAreaChart } from "@mtt/ui/vendor/evilcharts/charts/echarts-area-chart";
import type { ChartConfig } from "@mtt/ui/vendor/evilcharts/charts/echarts-area-chart";
import { useMemo } from "react";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { OTHER_SERIES_COLOR, SERIES_COLORS, TOP_SERIES } from "@/components/charts/series-colors";
import { PanelFrame } from "@/components/panel-frame";
import { StatusCopy } from "@/components/status-copy";
import { usePortName } from "@/features/mesh-network/use-port-name";
import { useFormatters } from "@/hooks/use-formatters";
import { timeSpanMs } from "@/lib/format";
import { stackedTraffic } from "../model";

/** Receptions over time, stacked by payload kind, so a peak shows what caused it. */
export function TrafficTypesChart({
  traffic,
  windowMs,
  window,
}: {
  traffic: Array<MeshTraffic>;
  windowMs: number | null;
  window: string;
}): ReactElement {
  const { formatMessage } = useIntl();
  const { formatAxisTime, formatValue, formatWhen } = useFormatters();
  const portName = usePortName();
  const { series, rows } = useMemo(() => stackedTraffic(traffic, TOP_SERIES, windowMs), [traffic, windowMs]);
  const other = formatMessage({ id: "page.meshes.detail.network.trafficChart.other", defaultMessage: "other" });
  const config: ChartConfig = Object.fromEntries(
    series.map(({ key, name }, index) => {
      const color = name === null ? OTHER_SERIES_COLOR : (SERIES_COLORS[index] ?? OTHER_SERIES_COLOR);
      return [key, { label: name === null ? other : portName(name), colors: { light: [color], dark: [color] } }];
    }),
  );

  const title = formatMessage({
    id: "page.meshes.detail.network.trafficChart",
    defaultMessage: "Receptions over time",
  });

  return (
    <PanelFrame
      title={title}
      description={formatMessage(
        {
          id: "page.meshes.detail.network.trafficChart.hint",
          defaultMessage: "Per {window}, by packet type.",
        },
        { window },
      )}
    >
      {rows.length < 2 ? (
        <StatusCopy>
          {formatMessage({
            id: "page.meshes.detail.network.trafficChart.few",
            defaultMessage: "Too few points in this range to draw a chart.",
          })}
        </StatusCopy>
      ) : (
        <EChartsAreaChart
          data={rows}
          config={config}
          xDataKey="time"
          label={title}
          stackType="stacked"
          className="h-64 w-full"
          curveType="monotone"
          animation={false}
          timeAxis
        >
          <EChartsAreaChart.Grid />
          <EChartsAreaChart.XAxis dataKey="time" tickFormatter={(value) => formatAxisTime(value, timeSpanMs(rows))} />
          <EChartsAreaChart.YAxis />
          <EChartsAreaChart.Tooltip labelFormatter={(value) => formatWhen(value)} valueFormatter={formatValue} />
          <EChartsAreaChart.Legend align="right" variant="horizontal-bar" hideable />
          {series.map(({ key }) => (
            <EChartsAreaChart.Area key={key} dataKey={key} variant="solid" strokeVariant="solid" strokeWidth={1.5} />
          ))}
        </EChartsAreaChart>
      )}
    </PanelFrame>
  );
}
