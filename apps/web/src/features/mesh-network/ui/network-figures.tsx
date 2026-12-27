import type { DeviceRead, MeshStatsResponse } from "@mtt/contracts";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { Kpi } from "@/components/kpi/kpi";
import { kpiPlateClass } from "@/components/kpi/kpi-shell";
import { PanelFrame } from "@/components/panel-frame";
import { SeriesPlot } from "@/components/series/series-plot";
import { StatsSection } from "@/components/stats-section";
import { StatusCopy } from "@/components/status-copy";
import { useFormatters } from "@/hooks/use-formatters";
import { parseWindowMs } from "@/lib/time";
import { activitySilences, CHANNEL_UTILIZATION, fillHops, silentHours, statsTimeRange } from "../model";
import { useMeshStatFigures } from "../use-mesh-stat-figures";
import { useSilenceNote } from "../use-silence-note";
import { BusiestNodesPanel } from "./busiest-nodes-panel";
import { GatewaysFrame } from "./gateways-frame";
import { HistogramPanel } from "./histogram-panel";
import type { HistogramColumn } from "./histogram-panel";
import { PacketTypesPanel } from "./packet-types-panel";
import { SignalPanel } from "./signal-panel";
import { TrafficTypesChart } from "./traffic-types-chart";

export function NetworkFigures({
  stats,
  byUuid,
  newNodes,
}: {
  stats: MeshStatsResponse;
  byUuid: Map<string, DeviceRead>;
  newNodes: number;
}): ReactElement {
  const { formatMessage } = useIntl();
  const { formatWhen } = useFormatters();
  const { summary } = stats;
  const figures = useMeshStatFigures(summary);
  const utilization = stats.airtime.find((row) => row.channel === CHANNEL_UTILIZATION);
  const silenceNote = useSilenceNote(activitySilences(stats));
  const silent = silentHours(stats.silences);
  const silenceSummary = [
    silent.mesh
      ? formatMessage(
          {
            id: "page.meshes.detail.network.silence.meshSummary",
            defaultMessage:
              "{hours, plural, one {# hour} other {# hours}} with nothing from this mesh while others kept arriving: check its gateways and their connection.",
          },
          { hours: silent.mesh },
        )
      : null,
    silent.unknown
      ? formatMessage(
          {
            id: "page.meshes.detail.network.silence.unknownSummary",
            defaultMessage:
              "{hours, plural, one {# hour} other {# hours}} with nothing from any mesh: this one or the server was down.",
          },
          { hours: silent.unknown },
        )
      : null,
  ]
    .filter(Boolean)
    .join(" ");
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
  if (summary.receptions === 0) {
    return (
      <StatusCopy>
        {formatMessage({
          id: "page.meshes.detail.network.empty",
          defaultMessage: "No packets heard on this mesh in this range.",
        })}{" "}
        {silenceSummary}
      </StatusCopy>
    );
  }

  return (
    <>
      <div className="oa-arrive grid gap-3 @md/page:grid-cols-2 @min-[57rem]/page:grid-cols-4" role="group">
        <Kpi
          className={kpiPlateClass}
          {...figures.packets}
          hint={formatMessage(
            {
              id: "page.meshes.detail.network.kpi.receptionsDecoded",
              defaultMessage: "{count, plural, one {# reception} other {# receptions}}, {decoded} decoded",
            },
            {
              count: summary.receptions,
              decoded: figures.decoded,
            },
          )}
        />
        <Kpi
          className={kpiPlateClass}
          {...figures.perPacket}
          hint={formatMessage({
            id: "page.meshes.detail.network.kpi.perPacketHint",
            defaultMessage: "Gateways that heard each packet",
          })}
        />
        <Kpi
          className={kpiPlateClass}
          {...figures.activeNodes}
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
                    defaultMessage: "{count, plural, one {# packet} other {# packets}} from rejected nodes",
                  },
                  { count: summary.rejected_packets },
                )
              : null,
          ]
            .filter(Boolean)
            .join(" · ")}
        />
        <Kpi className={kpiPlateClass} {...figures.utilization} />
      </div>
      <StatsSection
        title={formatMessage({ id: "page.meshes.detail.network.section.activity", defaultMessage: "Activity" })}
        description={silenceSummary}
      >
        <div className="grid gap-3 @4xl/page:grid-cols-2">
          <TrafficTypesChart stats={stats} />
          <PanelFrame
            title={formatMessage({ id: "page.meshes.detail.network.activityChart", defaultMessage: "Active nodes" })}
            description={formatMessage(
              {
                id: "page.meshes.detail.network.activityChartHint",
                defaultMessage: "Nodes that sent a packet, per {window}.",
              },
              { window: stats.activity_window },
            )}
          >
            <SeriesPlot
              points={stats.activity.nodes}
              timeRange={statsTimeRange(stats)}
              seriesLabel={formatMessage({
                id: "page.meshes.detail.network.activityChart",
                defaultMessage: "Active nodes",
              })}
              windowMs={parseWindowMs(stats.activity_window)}
              note={silenceNote}
              className="h-64 w-full"
            />
          </PanelFrame>
          {/* Not drawn when no node reports device metrics; the utilization KPI already says so. */}
          {utilization ? (
            <PanelFrame
              className="@4xl/page:col-span-2"
              title={formatMessage({
                id: "page.meshes.detail.network.utilizationChart",
                defaultMessage: "Channel utilization (%)",
              })}
              description={formatMessage({
                id: "page.meshes.detail.network.utilizationChartHint",
                defaultMessage: "Mean of the nodes that report it.",
              })}
            >
              <SeriesPlot
                points={utilization.points}
                timeRange={statsTimeRange(stats)}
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
        <div className="grid gap-3 @4xl/page:grid-cols-2">
          <HistogramPanel
            title={formatMessage({ id: "page.meshes.detail.network.hops.title", defaultMessage: "Hops" })}
            hint={formatMessage({
              id: "page.meshes.detail.network.hops.description",
              defaultMessage: "Hops to reach a gateway; 0 is direct.",
            })}
            valueLabel={formatMessage({ id: "page.meshes.detail.network.hops.value", defaultMessage: "Packets" })}
            columns={hopColumns}
          />
          <SignalPanel signal={stats.signal} />
        </div>
        <GatewaysFrame stats={stats} byUuid={byUuid} />
      </StatsSection>
    </>
  );
}
