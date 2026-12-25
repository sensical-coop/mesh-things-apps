import type { DeviceRead } from "@mtt/contracts";
import { RiForbidLine, RiPulseLine, RiRouterLine, RiVolumeMuteLine } from "@remixicon/react";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { Kpi } from "@/components/kpi/kpi";
import { kpiPlateClass } from "@/components/kpi/kpi-shell";
import { deviceLastSeen, isDeviceLive } from "@/features/device/model";
import { parseWindowMs } from "@/lib/time";
import type { MeshAttention } from "../model";
import { useMeshProblemLabels } from "../use-mesh-problem-labels";

export type MeshDeviceKpisProps = {
  /** `undefined` while they load. */
  devices: Array<DeviceRead> | undefined;
  attention: MeshAttention | undefined;
  /** When the devices arrived. */
  now: number;
};

/** How the mesh's devices stand, counted as the table's filters count them. */
export function MeshDeviceKpis({ devices, attention, now }: MeshDeviceKpisProps): ReactElement {
  const { formatMessage, formatNumber } = useIntl();
  const problemLabels = useMeshProblemLabels();
  const silent = devices?.filter((device) => !isDeviceLive(device, now));
  const dayAgo = now - parseWindowMs("24h")!;
  const count = (list: Array<DeviceRead> | undefined) => list && formatNumber(list.length);

  return (
    <div className="oa-arrive grid gap-3 @min-[22rem]/page:grid-cols-2 @min-[57rem]/page:grid-cols-4" role="group">
      <Kpi
        className={kpiPlateClass}
        icon={RiPulseLine}
        label={formatMessage({ id: "page.meshes.detail.devices.kpi.live", defaultMessage: "Live" })}
        value={devices && silent && formatNumber(devices.length - silent.length)}
        hint={
          devices &&
          formatMessage(
            {
              id: "page.meshes.detail.devices.kpi.liveHint",
              defaultMessage: "of {total, plural, one {# device} other {# devices}}",
            },
            { total: devices.length },
          )
        }
      />
      <Kpi
        className={kpiPlateClass}
        icon={RiVolumeMuteLine}
        label={formatMessage({ id: "page.meshes.detail.devices.kpi.silent", defaultMessage: "Silent" })}
        value={count(silent)}
        hint={
          silent &&
          formatMessage(
            {
              id: "page.meshes.detail.devices.kpi.silentHint",
              defaultMessage: "{count, plural, =0 {none for over a day} other {# for over a day}}",
            },
            // Never heard counts as over a day.
            { count: silent.filter((device) => !(Date.parse(deviceLastSeen(device) ?? "") >= dayAgo)).length },
          )
        }
      />
      <Kpi
        className={kpiPlateClass}
        icon={RiRouterLine}
        label={problemLabels.gatewaysDown}
        value={count(attention?.gatewaysDown)}
        hint={
          devices &&
          formatMessage(
            {
              id: "page.meshes.detail.devices.kpi.gatewaysHint",
              defaultMessage: "of {total, plural, one {# gateway} other {# gateways}}",
            },
            { total: devices.filter((device) => device.is_gateway).length },
          )
        }
      />
      <Kpi
        className={kpiPlateClass}
        icon={RiForbidLine}
        label={problemLabels.blocked}
        value={count(attention?.blocked)}
        hint={
          attention &&
          formatMessage({
            id: "page.meshes.detail.attention.blockedHint",
            defaultMessage: "Their packets are dropped.",
          })
        }
      />
    </div>
  );
}
