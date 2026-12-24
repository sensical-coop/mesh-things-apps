import type { DeviceRead, MeshStatsResponse } from "@mtt/contracts";
import { cx } from "@mtt/ui/utils";
import { RiBroadcastLine, RiNodeTree, RiPulseLine, RiStackLine } from "@remixicon/react";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { Kpi } from "@/components/kpi/kpi";
import { PanelFrame } from "@/components/panel-frame";
import { SeriesPlot } from "@/components/series/series-plot";
import { StatusCopy } from "@/components/status-copy";
import { useFormatters } from "@/hooks/use-formatters";
import { parseWindowMs } from "@/lib/time";
import { fillHops, fillSignalBuckets } from "../model";
import { BusiestNodesPanel } from "./busiest-nodes-panel";
import { GatewaysFrame } from "./gateways-frame";
import { HistogramPanel } from "./histogram-panel";
import type { HistogramColumn } from "./histogram-panel";
import { PacketTypesPanel } from "./packet-types-panel";
import { StatsSection } from "./stats-section";
import { TrafficTypesChart } from "./traffic-types-chart";

const CHANNEL_UTILIZATION = "device_metrics.channel_utilization";
// Panels float on the white console card, like the KPIs above them.
const PANEL = "bg-background-secondary-default";
// The API's signal bucket sizes (`SIGNAL_STEPS` in the backend's mesh_stats).
const SNR_STEP = 2.5;
const RSSI_STEP = 10;

export function NetworkFigures({
  stats,
  byUuid,
  newNodes,
  formatNumber,
}: {
  stats: MeshStatsResponse;
  byUuid: Map<string, DeviceRead>;
  newNodes: number;
  formatNumber: ReturnType<typeof useIntl>["formatNumber"];
}): ReactElement {
  const { formatMessage } = useIntl();
  const { formatWhen } = useFormatters();
  const { summary } = stats;
  const dash = formatMessage({ id: "common.format.emDash", defaultMessage: "—" });
  const percent = (value: number | null | undefined) =>
    value == null ? dash : formatNumber(value / 100, { style: "percent", maximumFractionDigits: 1 });
  const utilization = stats.airtime.find((row) => row.channel === CHANNEL_UTILIZATION);
  const hourly = formatMessage(
    { id: "page.meshes.detail.network.hourlyNote", defaultMessage: "Counted per hour, from {start}." },
    { start: formatWhen(stats.hourly_start) },
  );

  const hopColumns: Array<HistogramColumn> = fillHops(stats.hops).map((row) => ({
    key: String(row.hops),
    tick: row.hops == null ? "?" : String(row.hops),
    label:
      row.hops == null
        ? formatMessage({ id: "page.meshes.detail.network.hops.unknown", defaultMessage: "Not reported" })
        : row.hops === 0
          ? formatMessage({ id: "page.meshes.detail.network.hops.direct", defaultMessage: "Direct" })
          : formatMessage(
              {
                id: "page.meshes.detail.network.hops.count",
                defaultMessage: "{count, plural, one {# hop} other {# hops}}",
              },
              { count: row.hops },
            ),
    value: row.packets,
  }));
  // A bucket is its lower bound; the tick shows it, the label names the whole step.
  const signalColumns = (
    buckets: MeshStatsResponse["signal"]["snr"],
    step: number,
    unit: string,
  ): Array<HistogramColumn> =>
    fillSignalBuckets(buckets, step).map((row) => ({
      key: String(row.bucket),
      tick: formatNumber(row.bucket),
      label: formatMessage(
        { id: "page.meshes.detail.network.signal.range", defaultMessage: "{from} to {to} {unit}" },
        { from: formatNumber(row.bucket), to: formatNumber(row.bucket + step), unit },
      ),
      value: row.receptions,
    }));
  const signalValue = formatMessage({ id: "page.meshes.detail.network.signal.value", defaultMessage: "Receptions" });

  if (summary.receptions === 0) {
    return (
      <StatusCopy>
        {formatMessage({
          id: "page.meshes.detail.network.empty",
          defaultMessage: "No packets heard on this mesh in this range.",
        })}
      </StatusCopy>
    );
  }

  return (
    <>
      <div className="oa-arrive grid gap-3 @md/page:grid-cols-2 @min-[57rem]/page:grid-cols-4" role="group">
        <Kpi
          className={PANEL}
          icon={RiStackLine}
          label={formatMessage({ id: "page.meshes.detail.network.kpi.packets", defaultMessage: "Packets" })}
          value={formatNumber(summary.packets)}
          hint={formatMessage(
            {
              id: "page.meshes.detail.network.kpi.receptionsDecoded",
              defaultMessage: "{count} receptions, {decoded} decoded",
            },
            {
              count: formatNumber(summary.receptions),
              decoded:
                summary.packets > summary.rejected_packets
                  ? formatNumber(summary.decoded_packets / (summary.packets - summary.rejected_packets), {
                      style: "percent",
                      maximumFractionDigits: 0,
                    })
                  : dash,
            },
          )}
        />
        <Kpi
          className={PANEL}
          icon={RiBroadcastLine}
          label={formatMessage({
            id: "page.meshes.detail.network.kpi.perPacket",
            defaultMessage: "Receptions per packet",
          })}
          value={
            summary.receptions_per_packet == null
              ? dash
              : formatNumber(summary.receptions_per_packet, { maximumFractionDigits: 2 })
          }
          hint={formatMessage({
            id: "page.meshes.detail.network.kpi.perPacketHint",
            defaultMessage: "Gateways that heard each packet",
          })}
        />
        <Kpi
          className={PANEL}
          icon={RiNodeTree}
          label={formatMessage({ id: "page.meshes.detail.network.kpi.activeNodes", defaultMessage: "Active nodes" })}
          value={formatNumber(summary.active_nodes)}
          hint={[
            formatMessage(
              {
                id: "page.meshes.detail.network.kpi.newNodes",
                defaultMessage: "{count, plural, =0 {No new nodes} one {# new node} other {# new nodes}} in this range",
              },
              { count: newNodes },
            ),
            summary.rejected_packets
              ? formatMessage(
                  {
                    id: "page.meshes.detail.network.kpi.rejectedHint",
                    defaultMessage: "{count} packets from rejected nodes",
                  },
                  { count: formatNumber(summary.rejected_packets) },
                )
              : null,
          ]
            .filter(Boolean)
            .join(" · ")}
        />
        <Kpi
          className={PANEL}
          icon={RiPulseLine}
          label={formatMessage({
            id: "page.meshes.detail.network.kpi.utilization",
            defaultMessage: "Channel utilization",
          })}
          value={percent(summary.channel_utilization_mean)}
          hint={
            summary.channel_utilization_peak == null
              ? formatMessage({
                  id: "page.meshes.detail.network.kpi.utilizationNone",
                  defaultMessage: "No node reports device metrics",
                })
              : formatMessage(
                  { id: "page.meshes.detail.network.kpi.utilizationPeak", defaultMessage: "Peak {value}" },
                  { value: percent(summary.channel_utilization_peak) },
                )
          }
        />
      </div>
      <StatsSection
        title={formatMessage({ id: "page.meshes.detail.network.section.activity", defaultMessage: "Activity" })}
      >
        <TrafficTypesChart traffic={stats.traffic} windowMs={parseWindowMs(stats.window)} window={stats.window} />
        <div className={cx("grid gap-3", utilization && "@4xl/page:grid-cols-2")}>
          <PanelFrame
            title={formatMessage({ id: "page.meshes.detail.network.activityChart", defaultMessage: "Active nodes" })}
            description={formatMessage(
              {
                id: "page.meshes.detail.network.activityChartHint",
                defaultMessage: "Nodes that sent at least one packet, per {window}",
              },
              { window: stats.activity_window },
            )}
          >
            <SeriesPlot
              points={stats.activity.nodes}
              seriesLabel={formatMessage({
                id: "page.meshes.detail.network.activityChart",
                defaultMessage: "Active nodes",
              })}
              windowMs={parseWindowMs(stats.activity_window)}
            />
          </PanelFrame>
          {/* Not drawn when no node reports device metrics; the utilization KPI already says so. */}
          {utilization ? (
            <PanelFrame
              title={formatMessage({
                id: "page.meshes.detail.network.utilizationChart",
                defaultMessage: "Channel utilization (%)",
              })}
              description={formatMessage({
                id: "page.meshes.detail.network.utilizationChartHint",
                defaultMessage: "Mean Ch. Util across nodes that report it.",
              })}
            >
              <SeriesPlot
                points={utilization.points}
                seriesLabel={formatMessage({
                  id: "page.meshes.detail.network.utilizationChart",
                  defaultMessage: "Channel utilization (%)",
                })}
                windowMs={parseWindowMs(stats.window)}
              />
            </PanelFrame>
          ) : null}
        </div>
      </StatsSection>
      <StatsSection
        title={formatMessage({
          id: "page.meshes.detail.network.section.transmitters",
          defaultMessage: "Who transmits",
        })}
        description={hourly}
      >
        <div className="grid gap-3 @4xl/page:grid-cols-2">
          <PacketTypesPanel traffic={stats.traffic} receptions={summary.receptions} />
          <BusiestNodesPanel nodes={stats.nodes} packets={summary.packets} byUuid={byUuid} />
        </div>
      </StatsSection>
      <StatsSection
        title={formatMessage({ id: "page.meshes.detail.network.section.radio", defaultMessage: "Radio" })}
        description={hourly}
      >
        <div className="grid gap-3 @4xl/page:grid-cols-3">
          <HistogramPanel
            title={formatMessage({ id: "page.meshes.detail.network.hops.title", defaultMessage: "Hops" })}
            hint={formatMessage({
              id: "page.meshes.detail.network.hops.description",
              defaultMessage: "Hops per packet until a gateway saw it; 0 is direct.",
            })}
            valueLabel={formatMessage({ id: "page.meshes.detail.network.hops.value", defaultMessage: "Packets" })}
            columns={hopColumns}
          />
          <HistogramPanel
            title={formatMessage({ id: "page.meshes.detail.network.snr.title", defaultMessage: "SNR" })}
            hint={formatMessage({
              id: "page.meshes.detail.network.snr.description",
              defaultMessage: "Receptions heard over the air (every 2.5 dB).",
            })}
            valueLabel={signalValue}
            columns={signalColumns(stats.signal.snr, SNR_STEP, "dB")}
          />
          <HistogramPanel
            title={formatMessage({ id: "page.meshes.detail.network.rssi.title", defaultMessage: "RSSI" })}
            hint={formatMessage({
              id: "page.meshes.detail.network.rssi.description",
              defaultMessage: "Receptions heard over the air (every 10 dBm).",
            })}
            valueLabel={signalValue}
            columns={signalColumns(stats.signal.rssi, RSSI_STEP, "dBm")}
          />
        </div>
        <GatewaysFrame stats={stats} byUuid={byUuid} />
      </StatsSection>
    </>
  );
}
