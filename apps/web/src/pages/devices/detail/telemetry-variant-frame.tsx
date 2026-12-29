import type { DeviceMeasurement, DeviceRead, DeviceTelemetryVariant } from "@mtt/contracts";
import { formatUnit } from "@mtt/domain/measurement/unit";
import {
  RiAlarmWarningLine,
  RiDatabase2Line,
  RiInformationLine,
  RiLineChartLine,
  RiPriceTag3Line,
  RiPulseLine,
  RiText,
  RiTimeLine,
} from "@remixicon/react";
import { legacyCreateColumnHelper } from "@tanstack/react-table/legacy";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { DataTable } from "@/components/data-table";
import { ListFrame } from "@/components/list-frame";
import { RelativeTime } from "@/components/relative-time";
import { limitsLabel } from "@/components/series/value-limits";
import { ruleLimits } from "@/features/alarm/model";
import { useDeviceAlarmRulesQuery } from "@/features/alarm/queries";
import { AlarmBellButton } from "@/features/alarm/ui/alarm-bell-button";
import { ArchiveButton } from "@/features/archive/ui/archive-button";
import { heardState, readingInterval, variantTitle } from "@/features/device/model";
import { LiveLabel } from "@/features/device/ui/live-label";
import { useFormatters } from "@/hooks/use-formatters";
import { useMeasurementName } from "@/hooks/use-measurement-name";

/** The channels of one reported variant, or (variant null) the ones blueprints derive. */
export type MeasurementGroup = { key: string; variant: DeviceTelemetryVariant | null; rows: Array<DeviceMeasurement> };

export type TelemetryVariantFrameProps = {
  group: MeasurementGroup;
  device: DeviceRead | undefined;
  canEdit: boolean;
  canArchive: boolean;
  onViewChart: (row: DeviceMeasurement) => void;
};

const col = legacyCreateColumnHelper<DeviceMeasurement>();

/** One telemetry variant as a console table plate: its channels, ranges, last reading and actions. */
export function TelemetryVariantFrame({
  group,
  device,
  canEdit,
  canArchive,
  onViewChart,
}: TelemetryVariantFrameProps): ReactElement {
  const { formatMessage, formatNumber } = useIntl();
  const { formatSecondsAsHms } = useFormatters();
  const measurementName = useMeasurementName();
  const rules = useDeviceAlarmRulesQuery(device?.uuid ?? "", Boolean(device));
  const { variant, rows } = group;
  const tv = variant?.telemetry_variant;
  const silenceInterval = readingInterval(device, tv);
  const dash = formatMessage({ id: "common.format.emDash", defaultMessage: "—" });

  const meta = (): string => {
    if (!variant || !tv) {
      return formatMessage({
        id: "page.devices.detail.variants.computedMeta",
        defaultMessage: "derived by the blueprints attached below",
      });
    }
    const interval =
      device?.reading_interval_seconds != null
        ? formatMessage(
            {
              id: "page.devices.detail.variants.deviceInterval",
              defaultMessage: "reads every {reading}, publishes every {publish}",
            },
            {
              reading: formatSecondsAsHms(device.reading_interval_seconds),
              publish: formatSecondsAsHms(device.publish_interval_seconds),
            },
          )
        : tv.default_reading_interval_seconds
          ? formatMessage(
              {
                id: "page.devices.detail.variants.defaultInterval",
                defaultMessage: "reads every {interval} by default",
              },
              { interval: formatSecondsAsHms(tv.default_reading_interval_seconds) },
            )
          : null;
    return [tv.description, interval].filter(Boolean).join(" · ");
  };

  const columns = [
    col.accessor((row) => measurementName(row.measurement_type.channel, row.measurement_type.display_name), {
      id: "measurement",
      header: formatMessage({ id: "page.devices.detail.variants.columns.measurement", defaultMessage: "Measurement" }),
      size: 200,
      meta: { icon: RiText },
    }),
    col.accessor((row) => formatUnit(row.measurement_type.native_unit), {
      id: "unit",
      header: formatMessage({ id: "page.devices.detail.variants.columns.unit", defaultMessage: "Unit" }),
      size: 120,
      meta: { icon: RiPriceTag3Line },
      cell: (info) => <span className="text-text-secondary">{info.getValue() || dash}</span>,
    }),
    col.display({
      id: "range",
      header: formatMessage({ id: "page.devices.detail.variants.columns.range", defaultMessage: "Valid range" }),
      meta: { icon: RiInformationLine },
      cell: ({ row: { original } }) => {
        const range = limitsLabel(ruleLimits(rules.data ?? [], original.measurement_type.channel), formatNumber);
        return range ? (
          <span className="text-text-secondary tabular-nums">{range}</span>
        ) : (
          <span className="text-text-tertiary">{dash}</span>
        );
      },
    }),
    col.accessor((row) => (row.last_seen ? heardState(row.last_seen, silenceInterval) : undefined), {
      id: "status",
      header: formatMessage({ id: "page.devices.detail.variants.columns.status", defaultMessage: "Status" }),
      size: 120,
      meta: { icon: RiPulseLine },
      cell: (info) => {
        const state = info.getValue();
        return state === undefined ? null : <LiveLabel state={state} />;
      },
    }),
    col.accessor("last_seen", {
      header: formatMessage({ id: "page.devices.detail.variants.columns.lastSeen", defaultMessage: "Last seen" }),
      size: 150,
      meta: { icon: RiTimeLine },
      cell: (info) => (
        <span className="text-text-secondary">
          <RelativeTime iso={info.getValue()} />
        </span>
      ),
    }),
    col.display({
      id: "chart",
      header: formatMessage({ id: "page.devices.detail.variants.columns.chart", defaultMessage: "Chart" }),
      size: 170,
      meta: { icon: RiLineChartLine },
      cell: ({ row: { original } }) => (
        <button
          type="button"
          onClick={() => onViewChart(original)}
          className="rounded-full text-caption-1-medium whitespace-nowrap text-text-primary underline underline-offset-2 outline-hidden focus-visible:ring-2 focus-visible:ring-border-focus-ring"
        >
          {formatMessage({ id: "page.devices.detail.variants.viewChart", defaultMessage: "View chart" })}
        </button>
      ),
    }),
    ...(canEdit && device?.is_allowed
      ? [
          col.display({
            id: "alarms",
            header: formatMessage({ id: "page.devices.detail.variants.columns.alarms", defaultMessage: "Alarms" }),
            size: 120,
            meta: { icon: RiAlarmWarningLine, align: "end" },
            cell: ({ row: { original } }) => (
              <AlarmBellButton
                device={device}
                channel={original.measurement_type.channel}
                label={measurementName(original.measurement_type.channel, original.measurement_type.display_name)}
              />
            ),
          }),
        ]
      : []),
    ...(canArchive && device
      ? [
          col.display({
            id: "archive",
            header: formatMessage({ id: "page.devices.detail.variants.columns.archive", defaultMessage: "S3 storage" }),
            size: 170,
            meta: { icon: RiDatabase2Line, align: "end", pinned: true },
            cell: () => <ArchiveButton device={device} />,
          }),
        ]
      : []),
  ];

  return (
    <ListFrame
      heading="h2"
      title={
        tv ? variantTitle(tv) : formatMessage({ id: "page.devices.detail.computedGroup", defaultMessage: "Computed" })
      }
      description={meta()}
    >
      <DataTable
        id="telemetry-variants"
        data={rows}
        columns={columns}
        getRowId={(row) => row.id}
        empty={formatMessage({ id: "page.devices.detail.variants.empty", defaultMessage: "Nothing to show." })}
      />
    </ListFrame>
  );
}
