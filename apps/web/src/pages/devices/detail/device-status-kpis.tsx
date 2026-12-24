import type { DeviceQualityResponse, DeviceRead } from "@mtt/contracts";
import { RiAlarmWarningLine, RiCheckboxCircleLine, RiFocus3Line, RiStackLine, RiTimeLine } from "@remixicon/react";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { Kpi } from "@/components/kpi/kpi";
import { kpiPlateClass } from "@/components/kpi/kpi-shell";
import { deviceLastSeen } from "@/features/device/model";
import { useDetectorName } from "@/hooks/use-detector-name";
import { useFormatters } from "@/hooks/use-formatters";
import { useRelative } from "@/hooks/use-relative";

export type DeviceStatusKpisProps = {
  device: DeviceRead | undefined;
  quality: DeviceQualityResponse | undefined;
  /** One of the two is still loading. */
  pending: boolean;
};

/** Whether the device is healthy at a glance: when it was last heard, then its last 24 hours of quality and alarms. */
export function DeviceStatusKpis({ device, quality, pending }: DeviceStatusKpisProps): ReactElement {
  const { formatMessage, formatNumber } = useIntl();
  const detectorName = useDetectorName();
  const { formatRatio, formatWhen } = useFormatters();
  const blank = pending ? undefined : formatMessage({ id: "common.format.emDash", defaultMessage: "—" });
  const lastSeen = device ? deviceLastSeen(device) : null;
  const heard = useRelative(lastSeen);
  const ratios = (quality?.channels ?? []).flatMap((channel) =>
    channel.completeness_ratio != null ? [channel.completeness_ratio] : [],
  );
  const fired = Object.entries(quality?.alarms_by_detector ?? {}).filter(([, count]) => count > 0);
  const alarms = fired.reduce((sum, [, count]) => sum + count, 0);

  return (
    <div className="oa-arrive grid grid-cols-[repeat(auto-fit,minmax(13rem,1fr))] gap-3" role="group">
      <Kpi
        className={kpiPlateClass}
        icon={RiTimeLine}
        label={formatMessage({ id: "page.devices.detail.identity.lastSeen", defaultMessage: "Last seen" })}
        value={device ? (heard ?? formatWhen(null)) : blank}
        hint={lastSeen ? formatWhen(lastSeen) : undefined}
      />
      <Kpi
        className={kpiPlateClass}
        icon={RiCheckboxCircleLine}
        label={formatMessage({ id: "page.devices.detail.status.kpi.completeness", defaultMessage: "Completeness" })}
        value={ratios.length ? formatRatio(ratios.reduce((sum, ratio) => sum + ratio, 0) / ratios.length) : blank}
        hint={
          ratios.length
            ? formatMessage(
                {
                  id: "page.devices.detail.status.kpi.completenessHint",
                  defaultMessage: "Average of {count, plural, one {# channel} other {# channels}}, last 24 hours",
                },
                { count: ratios.length },
              )
            : undefined
        }
      />
      <Kpi
        className={kpiPlateClass}
        icon={RiStackLine}
        label={formatMessage({ id: "page.devices.detail.status.kpi.points", defaultMessage: "Points" })}
        value={quality ? formatNumber(quality.points_ingested) : blank}
        hint={
          quality
            ? formatMessage({
                id: "page.devices.detail.status.kpi.pointsHint",
                defaultMessage: "Ingested in the last 24 hours",
              })
            : undefined
        }
      />
      <Kpi
        className={kpiPlateClass}
        icon={RiFocus3Line}
        label={formatMessage({ id: "page.devices.detail.status.kpi.inRange", defaultMessage: "In range" })}
        value={quality?.range_ratio != null ? formatRatio(quality.range_ratio) : blank}
        hint={
          !quality
            ? undefined
            : quality.range_ratio != null
              ? formatMessage({
                  id: "page.devices.detail.status.kpi.inRangeHint",
                  defaultMessage: "Of the hours it reported, without a range alarm",
                })
              : formatMessage({
                  id: "page.devices.detail.status.kpi.inRangeNone",
                  defaultMessage: "No hours reported yet",
                })
        }
      />
      <Kpi
        className={kpiPlateClass}
        icon={RiAlarmWarningLine}
        label={formatMessage({ id: "page.devices.detail.status.kpi.alarms", defaultMessage: "Alarms" })}
        value={quality ? formatNumber(alarms) : blank}
        hint={
          !quality
            ? undefined
            : fired.length
              ? fired.map(([detector, count]) => `${detectorName(detector)} ${formatNumber(count)}`).join(" · ")
              : formatMessage({
                  id: "page.devices.detail.status.kpi.alarmsNone",
                  defaultMessage: "None in the last 24 hours",
                })
        }
      />
    </div>
  );
}
