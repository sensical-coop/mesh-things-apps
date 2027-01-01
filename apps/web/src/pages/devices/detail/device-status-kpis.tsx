import type { DeviceQualityResponse } from "@mtt/contracts";
import { RiAlarmWarningLine, RiCheckboxCircleLine, RiFocus3Line, RiStackLine } from "@remixicon/react";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { Kpi } from "@/components/kpi/kpi";
import { kpiPlateClass } from "@/components/kpi/kpi-shell";
import { useDetectorName } from "@/hooks/use-detector-name";
import { useFormatters } from "@/hooks/use-formatters";

export type DeviceStatusKpisProps = {
  quality: DeviceQualityResponse | undefined;
  pending: boolean;
};

/** Whether the device is healthy at a glance: its last 24 hours of quality and alarms. */
export function DeviceStatusKpis({ quality, pending }: DeviceStatusKpisProps): ReactElement {
  const { formatMessage, formatNumber } = useIntl();
  const detectorName = useDetectorName();
  const { formatRatio } = useFormatters();
  const blank = pending ? undefined : formatMessage({ id: "common.format.emDash", defaultMessage: "—" });
  const ratios = (quality?.channels ?? []).flatMap((channel) =>
    channel.completeness_ratio != null ? [channel.completeness_ratio] : [],
  );
  const fired = Object.entries(quality?.alarms_by_detector ?? {}).filter(([, count]) => count > 0);
  const alarms = fired.reduce((sum, [, count]) => sum + count, 0);

  return (
    <div className="oa-arrive grid grid-cols-[repeat(auto-fit,minmax(13rem,1fr))] gap-3" role="group">
      <Kpi
        className={kpiPlateClass}
        icon={RiCheckboxCircleLine}
        label={formatMessage({ id: "page.devices.detail.status.kpi.completeness", defaultMessage: "Completeness" })}
        value={ratios.length ? formatRatio(ratios.reduce((sum, ratio) => sum + ratio, 0) / ratios.length) : blank}
      />
      <Kpi
        className={kpiPlateClass}
        icon={RiStackLine}
        label={formatMessage({ id: "page.devices.detail.status.kpi.points", defaultMessage: "Points" })}
        value={quality ? formatNumber(quality.points_ingested) : blank}
      />
      <Kpi
        className={kpiPlateClass}
        icon={RiFocus3Line}
        label={formatMessage({ id: "page.devices.detail.status.kpi.inRange", defaultMessage: "In range" })}
        value={quality?.range_ratio != null ? formatRatio(quality.range_ratio) : blank}
        hint={
          quality && quality.range_ratio == null
            ? formatMessage({
                id: "page.devices.detail.status.kpi.inRangeNone",
                defaultMessage: "No hours reported yet",
              })
            : undefined
        }
      />
      <Kpi
        className={kpiPlateClass}
        icon={RiAlarmWarningLine}
        label={formatMessage({ id: "page.devices.detail.status.kpi.alarms", defaultMessage: "Alarms" })}
        value={quality ? formatNumber(alarms) : blank}
        hint={
          fired.length
            ? fired.map(([detector, count]) => `${detectorName(detector)} ${formatNumber(count)}`).join(" · ")
            : undefined
        }
      />
    </div>
  );
}
