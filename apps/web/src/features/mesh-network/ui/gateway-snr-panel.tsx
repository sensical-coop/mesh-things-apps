import type { NodeTrafficResponse } from "@mtt/contracts";
import { EChartsAreaChart } from "@mtt/ui/vendor/evilcharts/charts/echarts-area-chart";
import type { ChartConfig } from "@mtt/ui/vendor/evilcharts/charts/echarts-area-chart";
import { useMemo } from "react";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { SERIES_COLORS, TOP_SERIES } from "@/components/charts/series-colors";
import { PanelFrame } from "@/components/panel-frame";
import { StatusCopy } from "@/components/status-copy";
import { useMeshDevicesQuery } from "@/features/mesh/queries";
import { useFormatters } from "@/hooks/use-formatters";
import { timeSpanMs } from "@/lib/format";
import { gatewaySnr } from "../model";
import { useNodeName } from "../use-node-name";
import { useRadioFormat } from "../use-radio-format";

/** How well each gateway hears a node over time, so a link that fades stands out from the rest. */
export function GatewaySnrPanel({ traffic }: { traffic: NodeTrafficResponse }): ReactElement {
  const { formatMessage } = useIntl();
  const { formatAxisTime, formatWhen } = useFormatters();
  const radio = useRadioFormat();
  const meshDevices = useMeshDevicesQuery(traffic.mesh_id);
  const byNode = useMemo(() => new Map((meshDevices.data ?? []).map((d) => [d.node_id, d])), [meshDevices.data]);
  const nodeName = useNodeName(byNode);
  const { series, rows, omitted } = useMemo(() => gatewaySnr(traffic, TOP_SERIES), [traffic]);
  const title = formatMessage({ id: "page.devices.detail.traffic.snr", defaultMessage: "SNR by gateway" });
  const config: ChartConfig = Object.fromEntries(
    series.map(({ key, node }, index) => {
      const color = SERIES_COLORS[index]!;
      return [key, { label: nodeName(node), colors: { light: [color], dark: [color] } }];
    }),
  );
  const description = [
    formatMessage(
      {
        id: "page.devices.detail.traffic.snrHint",
        defaultMessage:
          "Mean SNR per {window} of the packets each gateway heard directly from this device. A gap means it heard none.",
      },
      { window: traffic.window },
    ),
    omitted
      ? formatMessage(
          {
            id: "page.devices.detail.traffic.snrTop",
            defaultMessage: "Shows the {count} gateways that heard it directly the most.",
          },
          { count: series.length },
        )
      : null,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <PanelFrame title={title} description={description}>
      {rows.length < 2 ? (
        <StatusCopy>
          {rows.length
            ? formatMessage({
                id: "page.meshes.detail.network.trafficChart.few",
                defaultMessage: "Too few points in this range to draw a chart.",
              })
            : formatMessage({
                id: "page.devices.detail.traffic.snrNone",
                defaultMessage: "No gateway heard this device directly in this range.",
              })}
        </StatusCopy>
      ) : (
        <EChartsAreaChart
          data={rows}
          config={config}
          xDataKey="time"
          label={title}
          className="h-64 w-full"
          curveType="monotone"
          animation={false}
          timeAxis
        >
          <EChartsAreaChart.Grid />
          <EChartsAreaChart.XAxis dataKey="time" tickFormatter={(value) => formatAxisTime(value, timeSpanMs(rows))} />
          <EChartsAreaChart.YAxis scale />
          <EChartsAreaChart.Tooltip labelFormatter={formatWhen} valueFormatter={radio.snrDb} />
          <EChartsAreaChart.Legend align="right" variant="horizontal-bar" hideable />
          {series.map(({ key }) => (
            <EChartsAreaChart.Area key={key} dataKey={key} variant="none" strokeVariant="solid" strokeWidth={2}>
              {/* A bucket with a gap on each side has no line, only its dot. */}
              <EChartsAreaChart.Dot />
              <EChartsAreaChart.ActiveDot variant="colored-border" />
            </EChartsAreaChart.Area>
          ))}
        </EChartsAreaChart>
      )}
    </PanelFrame>
  );
}
