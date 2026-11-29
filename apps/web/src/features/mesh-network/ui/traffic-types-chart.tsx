import type { MeshTraffic } from "@mtt/contracts";
import { EChartsAreaChart, type ChartConfig } from "@mtt/ui/components/evilcharts/charts/echarts-area-chart";
import { RiStackLine } from "@remixicon/react";
import { type ReactElement, useMemo } from "react";
import { useIntl } from "react-intl";
import { KpiPanel } from "@/components/kpi/kpi-panel";
import { StatusCopy } from "@/components/status-copy";
import { useFormatters } from "@/hooks/use-formatters";
import { portnumLabel, stackedTraffic } from "../model";

/** Kinds drawn on their own; the rest stack as one "other" band. */
const TOP_KINDS = 5;
const KIND_COLORS = ["chart-1", "chart-4", "chart-3", "chart-5", "chart-2"].map((token) => `var(--color-${token})`);
const OTHER_COLOR = "var(--color-chart-neutral)";

/** Receptions over time, stacked by payload kind, so a peak shows what caused it. */
export function TrafficTypesChart({
  traffic,
  windowMs,
  window,
}: {
  traffic: MeshTraffic[];
  windowMs: number | null;
  window: string;
}): ReactElement {
  const { formatMessage } = useIntl();
  const { formatClock, formatWhen } = useFormatters();
  const { series, rows } = useMemo(() => stackedTraffic(traffic, TOP_KINDS, windowMs), [traffic, windowMs]);
  const other = formatMessage({ id: "page.meshes.detail.network.trafficChart.other", defaultMessage: "other" });
  const config: ChartConfig = Object.fromEntries(
    series.map(({ key, name }, index) => {
      const color = name === null ? OTHER_COLOR : (KIND_COLORS[index] ?? OTHER_COLOR);
      return [key, { label: name === null ? other : portnumLabel(name), colors: { light: [color], dark: [color] } }];
    }),
  );

  return (
    <KpiPanel
      className="bg-background-secondary-default"
      icon={RiStackLine}
      label={formatMessage({ id: "page.meshes.detail.network.trafficChart", defaultMessage: "Receptions over time" })}
      hint={formatMessage(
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
          stackType="stacked"
          className="h-64 w-full"
          curveType="monotone"
          animation={false}
        >
          <EChartsAreaChart.Grid />
          <EChartsAreaChart.XAxis dataKey="time" tickFormatter={(value) => formatClock(value)} />
          <EChartsAreaChart.YAxis />
          <EChartsAreaChart.Tooltip labelFormatter={(value) => formatWhen(value)} />
          <EChartsAreaChart.Legend align="left" variant="horizontal-bar" />
          {series.map(({ key }) => (
            <EChartsAreaChart.Area key={key} dataKey={key} variant="solid" strokeVariant="solid" strokeWidth={1.5} />
          ))}
        </EChartsAreaChart>
      )}
    </KpiPanel>
  );
}
