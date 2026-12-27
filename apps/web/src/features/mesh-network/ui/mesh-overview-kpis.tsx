import type { DeviceRead } from "@mtt/contracts";
import { cx } from "@mtt/ui/utils";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { Kpi } from "@/components/kpi/kpi";
import { kpiPlateClass } from "@/components/kpi/kpi-shell";
import { Sparkline } from "@/components/series/sparkline";
import { SkeletonBlock } from "@/components/skeleton-block";
import { deviceState } from "@/features/device/model";
import { parseWindowMs } from "@/lib/time";
import { CHANNEL_UTILIZATION, newDevices, RANGE_MS, receptionPoints } from "../model";
import { useMeshStatsQuery } from "../queries";
import { useMeshStatFigures } from "../use-mesh-stat-figures";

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
  const { formatMessage } = useIntl();
  const stats = useMeshStatsQuery(meshId, "24h");
  const figures = useMeshStatFigures(stats.data?.summary);
  const blank = stats.isPending ? undefined : figures.dash;
  const noChart = stats.isPending ? <SkeletonBlock className="h-10" /> : null;
  const data = stats.data;
  const list = devices ?? [];
  // A blocked gateway is silent on purpose: it is neither live nor down.
  const gateways = list.filter((device) => device.is_gateway && device.is_allowed);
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
        {...figures.activeNodes}
        value={figures.activeNodes.value ?? blank}
        hint={
          devices && data
            ? formatMessage(
                {
                  id: "page.meshes.detail.overview.activeHint",
                  defaultMessage: "of {total, number} registered, {fresh, plural, =0 {none new} other {# new}}",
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
              windowMs={parseWindowMs(data.activity_window)}
            />
          ) : (
            noChart
          )
        }
      />
      <Kpi
        className={kpiPlateClass}
        {...figures.packets}
        value={figures.packets.value ?? blank}
        hint={
          figures.decoded
            ? formatMessage(
                { id: "page.meshes.detail.overview.decodedHint", defaultMessage: "{decoded} decoded" },
                { decoded: figures.decoded },
              )
            : undefined
        }
        chart={
          data ? (
            <Sparkline
              points={receptionPoints(data.traffic, parseWindowMs(data.window))}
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
        {...figures.utilization}
        value={figures.utilization.value ?? blank}
        chart={
          data && utilization ? (
            <Sparkline
              points={utilization.points}
              label={figures.utilization.label}
              windowMs={parseWindowMs(data.window)}
            />
          ) : (
            noChart
          )
        }
      />
      <Kpi
        className={kpiPlateClass}
        {...figures.perPacket}
        value={figures.perPacket.value ?? blank}
        hint={
          devices
            ? formatMessage(
                {
                  id: "page.meshes.detail.overview.gatewaysLive",
                  defaultMessage: "{live, number} of {total, plural, one {# gateway} other {# gateways}} live",
                },
                {
                  live: gateways.filter((device) => deviceState(device, now) === "live").length,
                  total: gateways.length,
                },
              )
            : undefined
        }
      />
    </div>
  );
}
