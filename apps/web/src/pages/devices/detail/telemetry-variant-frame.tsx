import type { DeviceMeasurement, DeviceRead, DeviceTelemetryVariant } from "@mtt/contracts";
import { formatUnit } from "@mtt/domain/measurement/unit";
import { isSilent } from "@mtt/domain/shared/silence";
import { DataTable } from "@mtt/ui/components/data-table";
import { Chip } from "@mtt/ui/vendor/boardui/base/badges/chip";
import {
  RiAlarmWarningLine,
  RiDatabase2Line,
  RiInformationLine,
  RiPriceTag3Line,
  RiPulseLine,
  RiText,
  RiTimeLine,
} from "@remixicon/react";
import { legacyCreateColumnHelper } from "@tanstack/react-table/legacy";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { ListFrame } from "@/components/list-frame";
import { limitsLabel } from "@/components/series/value-limits";
import { AlarmBellButton } from "@/features/alarm/ui/alarm-bell-button";
import { ArchiveButton } from "@/features/archive/ui/archive-button";
import { useDataTableLabels } from "@/hooks/use-data-table-labels";
import { useFormatters } from "@/hooks/use-formatters";
import { channelShortName } from "@/lib/measurement";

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
  const tableLabels = useDataTableLabels();
  const { formatLastSeen, formatWhen, toRelative, formatSecondsAsHms } = useFormatters();
  const { variant, rows } = group;
  const tv = variant?.telemetry_variant;
  const silenceInterval = device?.reading_interval_seconds ?? tv?.default_reading_interval_seconds;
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
    col.accessor((row) => row.measurement_type.display_name ?? channelShortName(row.measurement_type.channel), {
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
        const range = limitsLabel({ min: original.valid_min ?? null, max: original.valid_max ?? null }, formatNumber);
        return range ? (
          <span className="text-text-secondary tabular-nums">{range}</span>
        ) : (
          <span className="text-text-tertiary">{dash}</span>
        );
      },
    }),
    col.accessor("last_seen", {
      header: formatMessage({ id: "page.devices.detail.variants.columns.lastSeen", defaultMessage: "Last seen" }),
      size: 170,
      meta: { icon: RiTimeLine },
      cell: (info) => {
        const seen = info.getValue();
        if (!seen) {
          return <span className="text-text-secondary">{formatLastSeen(null)}</span>;
        }
        return (
          <span className="flex items-center gap-2 text-text-secondary" title={formatWhen(seen)}>
            {toRelative(seen) ?? formatWhen(seen)}
            {isSilent(seen, silenceInterval) ? (
              <Chip variant="caption" color="rose" className="shrink-0 rounded-full">
                {formatMessage({ id: "feature.device.silentBadge.silent", defaultMessage: "Silent" })}
              </Chip>
            ) : null}
          </span>
        );
      },
    }),
    col.display({
      id: "chart",
      header: formatMessage({ id: "page.devices.detail.variants.columns.chart", defaultMessage: "Chart" }),
      size: 170,
      meta: { icon: RiPulseLine },
      cell: ({ row: { original } }) => (
        <button
          type="button"
          onClick={() => onViewChart(original)}
          className="rounded-full text-caption-1-medium whitespace-nowrap text-accent-600 outline-hidden hover:underline focus-visible:ring-2 focus-visible:ring-border-focus-ring"
        >
          {formatMessage({ id: "page.devices.detail.variants.viewChart", defaultMessage: "View chart" })}
        </button>
      ),
    }),
    ...(canEdit && device
      ? [
          col.display({
            id: "alarms",
            header: formatMessage({ id: "page.devices.detail.variants.columns.alarms", defaultMessage: "Alarms" }),
            size: 120,
            meta: { icon: RiAlarmWarningLine, align: "end" },
            cell: ({ row: { original } }) => (
              <AlarmBellButton
                deviceUuid={device.uuid}
                channel={original.measurement_type.channel}
                label={original.measurement_type.display_name ?? original.measurement_type.channel}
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
        tv
          ? (tv.name ?? tv.payload_kind)
          : formatMessage({ id: "page.devices.detail.computedGroup", defaultMessage: "Computed" })
      }
      description={meta()}
    >
      <DataTable id="telemetry-variants" data={rows} columns={columns} getRowId={(row) => row.id} {...tableLabels} />
    </ListFrame>
  );
}
