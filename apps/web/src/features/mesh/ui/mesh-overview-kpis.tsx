import type { DeviceRead } from "@mtt/contracts";
import { RiBroadcastLine, RiNodeTree, RiPulseLine, RiStackLine } from "@remixicon/react";
import { useQuery } from "@tanstack/react-query";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { Kpi } from "@/components/kpi/kpi";
import { Sparkline } from "@/components/series/sparkline";
import { isDeviceLive } from "@/features/device/model";
import { RANGE_MS, newDevices, stackedTraffic, windowMs } from "@/features/mesh-network/model";
import { readingsRepository } from "@/features/readings/repository";

const PANEL = "bg-background-secondary-default";
const CHANNEL_UTILIZATION = "device_metrics.channel_utilization";
const REFRESH_MS = 60_000;

/** How the mesh did over the last day: who spoke, how much, how busy the channel was and how well gateways cover it. */
export function MeshOverviewKpis({ meshId, devices }: { meshId: string; devices: DeviceRead[] | undefined }): ReactElement {
  const { formatMessage, formatNumber } = useIntl();
  const stats = useQuery({ ...readingsRepository.meshStats(meshId, { range: "24h" }), refetchInterval: REFRESH_MS });
  const dash = formatMessage({ id: "common.format.emDash", defaultMessage: "—" });
  const data = stats.data;
  const summary = data?.summary;
  const list = devices ?? [];
  const gateways = list.filter((device) => device.is_gateway);
  const percent = (value: number | null | undefined) =>
    value == null ? dash : formatNumber(value / 100, { style: "percent", maximumFractionDigits: 1 });
  const utilization = data?.airtime.find((row) => row.channel === CHANNEL_UTILIZATION);
  const receptionsLabel = formatMessage({ id: "page.meshes.detail.network.signal.value", defaultMessage: "Receptions" });

  return (
    <div className="oa-arrive grid gap-3 sm:grid-cols-2 lg:grid-cols-4" role="group">
      <Kpi
        className={PANEL}
        icon={RiNodeTree}
        label={formatMessage({ id: "page.meshes.detail.network.kpi.activeNodes", defaultMessage: "Active nodes" })}
        value={summary ? formatNumber(summary.active_nodes) : dash}
        hint={
          devices && data
            ? formatMessage(
                {
                  id: "page.meshes.detail.overview.activeHint",
                  defaultMessage: "of {total} registered, {fresh, plural, =0 {none new} other {# new}}",
                },
                { total: list.length, fresh: newDevices(list, RANGE_MS["24h"], Date.parse(data.generated_at)) },
              )
            : undefined
        }
        chart={
          data ? (
            <Sparkline
              points={data.activity.nodes}
              label={formatMessage({ id: "page.meshes.detail.network.activityChart", defaultMessage: "Active nodes" })}
              windowMs={windowMs(data.activity_window)}
            />
          ) : null
        }
      />
      <Kpi
        className={PANEL}
        icon={RiStackLine}
        label={formatMessage({ id: "page.meshes.detail.network.kpi.packets", defaultMessage: "Packets" })}
        value={summary ? formatNumber(summary.packets) : dash}
        hint={
          summary
            ? formatMessage(
                { id: "page.meshes.detail.overview.decodedHint", defaultMessage: "{decoded} decoded" },
                {
                  decoded:
                    summary.packets > summary.rejected_packets
                      ? formatNumber(summary.decoded_packets / (summary.packets - summary.rejected_packets), {
                          style: "percent",
                          maximumFractionDigits: 0,
                        })
                      : dash,
                },
              )
            : undefined
        }
        chart={
          data ? (
            <Sparkline
              // Every kind summed into the one `other` column.
              points={stackedTraffic(data.traffic, 0, windowMs(data.window)).rows.map((row) => ({
                time: String(row.time),
                value: row.other ?? 0,
              }))}
              label={receptionsLabel}
              windowMs={windowMs(data.window)}
            />
          ) : null
        }
      />
      <Kpi
        className={PANEL}
        icon={RiPulseLine}
        label={formatMessage({ id: "page.meshes.detail.network.kpi.utilization", defaultMessage: "Channel utilization" })}
        value={summary ? percent(summary.channel_utilization_mean) : dash}
        hint={
          summary
            ? summary.channel_utilization_peak == null
              ? formatMessage({
                  id: "page.meshes.detail.network.kpi.utilizationNone",
                  defaultMessage: "No node reports device metrics",
                })
              : formatMessage(
                  { id: "page.meshes.detail.network.kpi.utilizationPeak", defaultMessage: "Peak {value}" },
                  { value: percent(summary.channel_utilization_peak) },
                )
            : undefined
        }
        chart={
          data && utilization ? (
            <Sparkline
              points={utilization.points}
              label={formatMessage({ id: "page.meshes.detail.network.kpi.utilization", defaultMessage: "Channel utilization" })}
              windowMs={windowMs(data.window)}
            />
          ) : null
        }
      />
      <Kpi
        className={PANEL}
        icon={RiBroadcastLine}
        label={formatMessage({ id: "page.meshes.detail.network.kpi.perPacket", defaultMessage: "Receptions per packet" })}
        value={
          summary?.receptions_per_packet == null ? dash : formatNumber(summary.receptions_per_packet, { maximumFractionDigits: 2 })
        }
        hint={
          devices
            ? formatMessage(
                {
                  id: "page.meshes.detail.overview.gatewaysLive",
                  defaultMessage: "{live} of {total, plural, one {# gateway} other {# gateways}} live",
                },
                { live: gateways.filter(isDeviceLive).length, total: gateways.length },
              )
            : undefined
        }
      />
    </div>
  );
}
