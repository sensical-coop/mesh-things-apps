import type { DeviceRead } from "@mtt/contracts";
import { cx } from "@mtt/ui/utils/cx";
import { RiBroadcastLine, RiNodeTree, RiPulseLine, RiStackLine } from "@remixicon/react";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { Kpi } from "@/components/kpi/kpi";
import { kpiPlateClass } from "@/components/kpi/kpi-shell";
import { Sparkline } from "@/components/series/sparkline";
import { SkeletonBlock } from "@/components/skeleton-block";
import { isDeviceLive } from "@/features/device/model";
import { useFormatters } from "@/hooks/use-formatters";
import { parseWindowMs } from "@/lib/time";
import { newDevices, stackedTraffic } from "../model";
import { useMeshStatsQuery } from "../queries";

const CHANNEL_UTILIZATION = "device_metrics.channel_utilization";

/** How the mesh did over the last day: who spoke, how much, how busy the channel was and how well gateways cover it. */
export function MeshOverviewKpis({
  meshId,
  devices,
  now,
  column = false,
}: {
  meshId: string;
  devices: Array<DeviceRead> | undefined;
  /** When the devices arrived. */
  now: number;
  /** Stacks the figures on a wide page, for the map that then sits on their right. */
  column?: boolean;
}): ReactElement {
  const { formatMessage, formatNumber } = useIntl();
  const { formatRatio } = useFormatters();
  const stats = useMeshStatsQuery(meshId, "24h");
  const dash = formatMessage({ id: "common.format.emDash", defaultMessage: "—" });
  const blank = stats.isPending ? undefined : dash;
  const noChart = stats.isPending ? <SkeletonBlock className="h-10" /> : null;
  const data = stats.data;
  const summary = data?.summary;
  const list = devices ?? [];
  const gateways = list.filter((device) => device.is_gateway);
  const percent = (value: number | null | undefined) =>
    value == null ? dash : formatNumber(value / 100, { style: "percent", maximumFractionDigits: 1 });
  const utilization = data?.airtime.find((row) => row.channel === CHANNEL_UTILIZATION);
  const receptionsLabel = formatMessage({
    id: "page.meshes.detail.network.signal.value",
    defaultMessage: "Receptions",
  });

  return (
    <div
      className={cx(
        "oa-arrive grid gap-3 @md/page:grid-cols-2",
        column ? "@5xl/page:grid-cols-1" : "@min-[57rem]/page:grid-cols-4",
      )}
      role="group"
    >
      <Kpi
        className={kpiPlateClass}
        icon={RiNodeTree}
        label={formatMessage({ id: "page.meshes.detail.network.kpi.activeNodes", defaultMessage: "Active nodes" })}
        value={summary ? formatNumber(summary.active_nodes) : blank}
        hint={
          devices && data
            ? formatMessage(
                {
                  id: "page.meshes.detail.overview.activeHint",
                  defaultMessage: "of {total, number} registered, {fresh, plural, =0 {none new} other {# new}}",
                },
                { total: list.length, fresh: newDevices(list, parseWindowMs("24h")!, Date.parse(data.generated_at)) },
              )
            : undefined
        }
        chart={
          data ? (
            <Sparkline
              points={data.activity.nodes}
              label={formatMessage({ id: "page.meshes.detail.network.activityChart", defaultMessage: "Active nodes" })}
              windowMs={parseWindowMs(data.activity_window)}
            />
          ) : (
            noChart
          )
        }
      />
      <Kpi
        className={kpiPlateClass}
        icon={RiStackLine}
        label={formatMessage({ id: "page.meshes.detail.network.kpi.packets", defaultMessage: "Packets" })}
        value={summary ? formatNumber(summary.packets) : blank}
        hint={
          summary
            ? formatMessage(
                { id: "page.meshes.detail.overview.decodedHint", defaultMessage: "{decoded} decoded" },
                {
                  decoded:
                    summary.packets > summary.rejected_packets
                      ? formatRatio(summary.decoded_packets / (summary.packets - summary.rejected_packets))
                      : dash,
                },
              )
            : undefined
        }
        chart={
          data ? (
            <Sparkline
              // Every kind summed into the one `other` column.
              points={stackedTraffic(data.traffic, 0, parseWindowMs(data.window)).rows.map((row) => ({
                time: String(row.time),
                value: row.other ?? 0,
              }))}
              label={receptionsLabel}
              windowMs={parseWindowMs(data.window)}
            />
          ) : (
            noChart
          )
        }
      />
      <Kpi
        className={kpiPlateClass}
        icon={RiPulseLine}
        label={formatMessage({
          id: "page.meshes.detail.network.kpi.utilization",
          defaultMessage: "Channel utilization",
        })}
        value={summary ? percent(summary.channel_utilization_mean) : blank}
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
              label={formatMessage({
                id: "page.meshes.detail.network.kpi.utilization",
                defaultMessage: "Channel utilization",
              })}
              windowMs={parseWindowMs(data.window)}
            />
          ) : (
            noChart
          )
        }
      />
      <Kpi
        className={kpiPlateClass}
        icon={RiBroadcastLine}
        label={formatMessage({
          id: "page.meshes.detail.network.kpi.perPacket",
          defaultMessage: "Receptions per packet",
        })}
        value={
          summary?.receptions_per_packet == null
            ? blank
            : formatNumber(summary.receptions_per_packet, { maximumFractionDigits: 2 })
        }
        hint={
          devices
            ? formatMessage(
                {
                  id: "page.meshes.detail.overview.gatewaysLive",
                  defaultMessage: "{live, number} of {total, plural, one {# gateway} other {# gateways}} live",
                },
                { live: gateways.filter((device) => isDeviceLive(device, now)).length, total: gateways.length },
              )
            : undefined
        }
      />
    </div>
  );
}
