import type { DeviceRead } from "@mtt/contracts";
import { isSilent } from "@mtt/domain/shared/silence";
import { RiBaseStationLine, RiPulseLine, RiRouterLine, RiTimeLine } from "@remixicon/react";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { Kpi } from "@/components/kpi/kpi";
import { deviceLastSeen, devicePosition, deviceTitle } from "@/features/device/model";
import { useFormatters } from "@/hooks/use-formatters";

const PANEL = "bg-background-secondary-default";

/** The mesh's fleet at a glance: how many devices, how many gateways, who is live and who was heard last. */
export function MeshOverviewKpis({ devices }: { devices: DeviceRead[] | undefined }): ReactElement {
  const { formatMessage, formatNumber } = useIntl();
  const { formatLastSeen, formatWhen, toRelative } = useFormatters();
  const dash = formatMessage({ id: "common.format.emDash", defaultMessage: "—" });
  const list = devices ?? [];
  const live = list.filter((device) => !isSilent(deviceLastSeen(device), device.publish_interval_seconds));
  const gateways = list.filter((device) => device.is_gateway);
  const latest = list.reduce<{ device: DeviceRead; at: string; ms: number } | null>((best, device) => {
    const at = deviceLastSeen(device);
    const ms = at ? Date.parse(at) : Number.NaN;
    return at && Number.isFinite(ms) && (!best || ms > best.ms) ? { device, at, ms } : best;
  }, null);
  const value = (count: number) => (devices ? formatNumber(count) : dash);

  return (
    <div className="oa-arrive grid gap-3 sm:grid-cols-2 lg:grid-cols-4" role="group">
      <Kpi
        className={PANEL}
        icon={RiRouterLine}
        label={formatMessage({ id: "page.meshes.detail.overview.devices", defaultMessage: "Devices" })}
        value={value(list.length)}
        hint={
          devices
            ? formatMessage(
                {
                  id: "page.meshes.detail.overview.devicesHint",
                  defaultMessage: "{nodes,plural,one{# node · {mapped} on the map} other{# nodes · {mapped} on the map}}",
                },
                { nodes: list.length - gateways.length, mapped: list.filter((device) => devicePosition(device)).length },
              )
            : undefined
        }
      />
      <Kpi
        className={PANEL}
        icon={RiBaseStationLine}
        label={formatMessage({ id: "page.meshes.detail.overview.gateways", defaultMessage: "Gateways" })}
        value={value(gateways.length)}
        hint={
          devices
            ? formatMessage(
                { id: "page.meshes.detail.overview.gatewaysHint", defaultMessage: "{live} live" },
                { live: live.filter((device) => device.is_gateway).length },
              )
            : undefined
        }
      />
      <Kpi
        className={PANEL}
        icon={RiPulseLine}
        label={formatMessage({ id: "page.meshes.detail.overview.live", defaultMessage: "Live" })}
        value={value(live.length)}
        hint={
          devices
            ? formatMessage(
                { id: "page.meshes.detail.overview.liveHint", defaultMessage: "{silent} silent" },
                { silent: list.length - live.length },
              )
            : undefined
        }
      />
      <Kpi
        className={PANEL}
        icon={RiTimeLine}
        label={formatMessage({ id: "page.meshes.detail.overview.lastHeard", defaultMessage: "Last heard" })}
        value={devices ? (latest ? (toRelative(latest.at) ?? formatWhen(latest.at)) : formatLastSeen(null)) : dash}
        hint={
          latest
            ? formatMessage(
                { id: "page.meshes.detail.overview.lastHeardHint", defaultMessage: "{device} · {when}" },
                { device: deviceTitle(latest.device), when: formatWhen(latest.at) },
              )
            : undefined
        }
      />
    </div>
  );
}
