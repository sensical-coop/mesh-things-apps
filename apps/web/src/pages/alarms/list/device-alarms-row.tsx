import type { DeviceRead, TelemetryVariantRead } from "@mtt/contracts";
import { cx } from "@mtt/ui/utils/cx";
import { RiAlarmWarningLine, RiArrowDownSLine, RiArrowRightSLine, RiPulseLine, RiText } from "@remixicon/react";
import { useMemo } from "react";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { RouterButtonLink } from "@/components/router-button-link";
import { SkeletonRows } from "@/components/skeleton-rows";
import { StatusCopy } from "@/components/status-copy";
import { TableCard } from "@/components/table-card";
import { alarmVariantGroups } from "@/features/alarm/model";
import { AlarmBellButton } from "@/features/alarm/ui/alarm-bell-button";
import { DeviceAbsenceToggle } from "@/features/alarm/ui/device-absence-toggle";
import { deviceTitle } from "@/features/device/model";
import { useDeviceMeasurementsQuery } from "@/features/device/queries";
import { DeviceKindLabel } from "@/features/device/ui/kind-label";
import { useDetectorName } from "@/hooks/use-detector-name";
import { routes } from "@/router";

const headClass =
  "h-10 bg-background-secondary-default px-3.5 text-start align-middle text-body-2-medium whitespace-nowrap text-text-secondary first:ps-4 last:pe-4 shadow-table-head last:shadow-table-head-end";

export type DeviceAlarmsRowProps = {
  device: DeviceRead;
  variants: ReadonlyArray<TelemetryVariantRead>;
  expanded: boolean;
  onToggle: () => void;
};

/**
 * One device on the alarms list. Its channels are fetched only once it's expanded,
 * so a large mesh costs one request per device someone actually opens.
 */
export function DeviceAlarmsRow({ device, variants, expanded, onToggle }: DeviceAlarmsRowProps): ReactElement {
  const { formatMessage } = useIntl();
  const detectorName = useDetectorName();
  const measurements = useDeviceMeasurementsQuery(device.uuid, expanded);
  const groups = useMemo(() => alarmVariantGroups(measurements.data ?? [], variants), [measurements.data, variants]);
  const channelsId = `alarm-channels-${device.uuid}`;

  return (
    <div className="flex flex-col gap-3 py-3 first:pt-0 last:pb-0">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <button
            type="button"
            className="inline-flex min-w-0 items-center gap-1.5 rounded-full text-start text-body-medium text-text-primary outline-hidden hover:underline hover:underline-offset-2 focus-visible:ring-2 focus-visible:ring-border-focus-ring"
            aria-expanded={expanded}
            aria-controls={channelsId}
            onClick={onToggle}
          >
            {expanded ? (
              <RiArrowDownSLine className="size-4 shrink-0" aria-hidden />
            ) : (
              <RiArrowRightSLine className="size-4 shrink-0" aria-hidden />
            )}
            <span className="min-w-0 wrap-break-word">{deviceTitle(device)}</span>
          </button>
          <DeviceKindLabel isGateway={device.is_gateway} />
        </div>
        <div className="flex w-full items-center justify-between gap-4 sm:w-auto">
          <DeviceAbsenceToggle device={device} />
          <RouterButtonLink to={routes.device} params={{ deviceUuid: device.uuid }} size="xs" variant="secondary">
            {formatMessage({ id: "page.alarms.list.open", defaultMessage: "Open" })}
          </RouterButtonLink>
        </div>
      </div>
      {expanded ? (
        <div id={channelsId} className="flex flex-col gap-3 pl-6">
          {measurements.isPending ? <SkeletonRows rows={2} /> : null}
          {measurements.isError ? (
            <StatusCopy>
              {formatMessage({
                id: "page.alarms.list.measurementsError",
                defaultMessage: "Channels didn't load. Collapse and expand the device to try again.",
              })}
            </StatusCopy>
          ) : null}
          {measurements.isSuccess && !groups.length ? (
            <StatusCopy>
              {formatMessage({
                id: "page.alarms.list.noMeasurements",
                defaultMessage: "No measurements discovered for this device yet.",
              })}
            </StatusCopy>
          ) : null}
          {groups.map((group) => (
            <div key={group.key} className="flex flex-col gap-2">
              <h4 className="min-w-0 text-caption-1-medium wrap-break-word text-text-secondary">
                {group.title ?? formatMessage({ id: "page.alarms.list.otherVariant", defaultMessage: "Other" })}
              </h4>
              <TableCard className="oa-arrive">
                <table className="oa-cards w-full min-w-lg table-fixed caption-bottom text-left text-body-2-regular tabular-nums">
                  <thead>
                    <tr>
                      <th className={cx(headClass, "w-72 wrap-break-word")}>
                        <span className="inline-flex items-center gap-1.5">
                          <RiText aria-hidden className="size-3.5 shrink-0" />
                          {formatMessage({ id: "page.alarms.list.columns.measurement", defaultMessage: "Measurement" })}
                        </span>
                      </th>
                      <th className={headClass}>
                        <span className="inline-flex items-center gap-1.5">
                          <RiPulseLine aria-hidden className="size-3.5 shrink-0" />
                          {formatMessage({
                            id: "page.alarms.list.columns.detectors",
                            defaultMessage: "Active detectors",
                          })}
                        </span>
                      </th>
                      <th className={cx(headClass, "text-end")}>
                        <span className="inline-flex w-full items-center justify-end gap-1.5">
                          <RiAlarmWarningLine aria-hidden className="size-3.5 shrink-0" />
                          {formatMessage({ id: "page.alarms.list.columns.actions", defaultMessage: "Actions" })}
                        </span>
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {group.channels.map((channel) => (
                      <tr key={channel.key} className="text-text-primary hover:bg-background-primary-hover">
                        <td className="h-8 w-72 py-0 ps-4 pe-3.5 align-middle wrap-break-word">{channel.label}</td>
                        <td
                          className="h-8 px-3.5 py-0 align-middle whitespace-nowrap text-text-secondary"
                          data-label={formatMessage({
                            id: "page.alarms.list.columns.detectors",
                            defaultMessage: "Active detectors",
                          })}
                        >
                          {channel.detectors.length
                            ? channel.detectors.map(detectorName).join(", ")
                            : formatMessage({ id: "page.alarms.list.none", defaultMessage: "None" })}
                        </td>
                        <td className="h-8 py-0 ps-3.5 pe-4 text-right align-middle whitespace-nowrap">
                          <AlarmBellButton deviceUuid={device.uuid} channel={channel.channel} label={channel.label} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </TableCard>
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}
