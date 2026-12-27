import type { DeviceRead, MeshDetector } from "@mtt/contracts";
import { formatUnit } from "@mtt/domain/measurement/unit";
import { RiAlarmWarningLine, RiCpuLine, RiPulseLine, RiRulerLine } from "@remixicon/react";
import { legacyCreateColumnHelper } from "@tanstack/react-table/legacy";
import { useMemo, useState } from "react";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { actionsColumn } from "@/components/actions-column";
import { DataTable } from "@/components/data-table";
import { DialogPresence } from "@/components/dialog-presence";
import { ListFrame } from "@/components/list-frame";
import type { LoadErrorProps } from "@/components/load-error";
import { RowLink } from "@/components/row-link";
import { limitsLabel } from "@/components/series/value-limits";
import { SettingsButton } from "@/components/settings-button";
import { SmartFilterToolbar } from "@/components/smart-filter-toolbar";
import { StateLabel } from "@/components/state-label";
import { configuredAlarms } from "@/features/alarm/model";
import type { ConfiguredAlarm } from "@/features/alarm/model";
import { AlarmChannelLabel } from "@/features/alarm/ui/alarm-channel-label";
import { AlarmDetectorsDialog } from "@/features/alarm/ui/alarm-detectors-dialog";
import { useAlarmFilterSpecs } from "@/features/alarm/use-alarm-filter-specs";
import type { AlarmFilterRow } from "@/features/alarm/use-alarm-filter-specs";
import { deviceTitle } from "@/features/device/model";
import { DeviceSettingsDialog } from "@/features/device/ui/settings-dialog";
import { useDetectorName } from "@/hooks/use-detector-name";
import { useMeasurementName } from "@/hooks/use-measurement-name";
import { useSmartFilters } from "@/hooks/use-smart-filters";
import { routes } from "@/router";

type Query<T> = Omit<LoadErrorProps["query"], "data"> & { data: Array<T> | undefined };
type ConfiguredRow = ConfiguredAlarm & AlarmFilterRow;

const col = legacyCreateColumnHelper<ConfiguredRow>();

export type ConfiguredAlarmsProps = { devices: Query<DeviceRead>; watched: Query<MeshDetector> };

/** Every alarm set on a mesh, each with the way to change it. */
export function ConfiguredAlarms({ devices, watched }: ConfiguredAlarmsProps): ReactElement {
  const { formatMessage, formatNumber } = useIntl();
  const detectorName = useDetectorName();
  const measurementName = useMeasurementName();
  const [editing, setEditing] = useState<ConfiguredRow | null>(null);

  const rows = useMemo<Array<ConfiguredRow> | undefined>(
    () =>
      watched.data && devices.data
        ? configuredAlarms(watched.data, devices.data).map((alarm) => ({
            ...alarm,
            deviceName: alarm.device ? deviceTitle(alarm.device) : "",
            channelName: alarm.watched
              ? measurementName(alarm.watched.measurement_type.channel, alarm.watched.measurement_type.display_name)
              : formatMessage({ id: "page.alarms.list.wholeDevice", defaultMessage: "Whole device" }),
          }))
        : undefined,
    [watched.data, devices.data, measurementName, formatMessage],
  );
  const filters = useSmartFilters<AlarmFilterRow>({ specs: useAlarmFilterSpecs() });
  const dash = formatMessage({ id: "common.format.emDash", defaultMessage: "—" });

  const columns = [
    col.accessor("deviceName", {
      header: formatMessage({ id: "page.alarms.list.columns.device", defaultMessage: "Device" }),
      size: 220,
      meta: { icon: RiCpuLine },
      cell: ({ row: { original } }) => (
        <RowLink to={routes.device} params={{ deviceUuid: original.deviceUuid }}>
          {original.deviceName}
        </RowLink>
      ),
    }),
    col.accessor("channelName", {
      header: formatMessage({ id: "page.alarms.list.columns.channel", defaultMessage: "Channel" }),
      size: 220,
      meta: { icon: RiPulseLine },
      cell: ({ row: { original } }) => (
        <AlarmChannelLabel channel={original.watched?.measurement_type.channel ?? null} name={original.channelName} />
      ),
    }),
    col.accessor((row) => row.detectors.map(detectorName).join(", "), {
      id: "detectors",
      header: formatMessage({ id: "page.alarms.list.columns.detectors", defaultMessage: "Detectors" }),
      size: 300,
      meta: { icon: RiAlarmWarningLine },
      // Grey, unlike in the history: here they are only turned on.
      cell: ({ row: { original } }) => (
        <span className="flex flex-wrap gap-1 @max-xl/table:justify-end">
          {original.detectors.map((detector) => (
            <StateLabel key={detector}>{detectorName(detector)}</StateLabel>
          ))}
        </span>
      ),
    }),
    col.display({
      id: "range",
      header: formatMessage({ id: "page.alarms.list.columns.range", defaultMessage: "Valid range" }),
      meta: { icon: RiRulerLine },
      cell: ({ row: { original } }) => {
        const range =
          original.watched &&
          limitsLabel(
            { min: original.watched.valid_min ?? null, max: original.watched.valid_max ?? null },
            formatNumber,
          );
        return range ? (
          <span className="tabular-nums">
            {[range, formatUnit(original.watched?.measurement_type.native_unit)].filter(Boolean).join(" ")}
          </span>
        ) : (
          <span className="text-text-tertiary">{dash}</span>
        );
      },
    }),
    col.display({
      ...actionsColumn(formatMessage),
      id: "actions",
      cell: ({ row: { original } }) => (
        <SettingsButton
          label={formatMessage(
            { id: "page.alarms.list.edit", defaultMessage: "Edit alarms: {device}, {channel}" },
            { device: original.deviceName, channel: original.channelName },
          )}
          onClick={() => setEditing(original)}
        />
      ),
    }),
  ];

  return (
    <>
      <ListFrame
        heading="h2"
        title={formatMessage({ id: "page.alarms.list.configured.title", defaultMessage: "Configured alarms" })}
        description={formatMessage({
          id: "page.alarms.list.configured.description",
          defaultMessage: "The channels and devices of this mesh being watched.",
        })}
        toolbar={<SmartFilterToolbar filters={filters} />}
      >
        <DataTable
          id="configured-alarms"
          query={watched.isError ? watched : devices}
          loadError={formatMessage({
            id: "page.alarms.list.configured.error",
            defaultMessage: "The configured alarms didn't load.",
          })}
          data={rows?.filter(filters.matches)}
          columns={columns}
          getRowId={(row) => row.id}
          pageResetKey={filters.appliedKey}
          empty={
            filters.active && rows?.length
              ? formatMessage({
                  id: "page.alarms.list.configured.emptyFiltered",
                  defaultMessage: "No configured alarms match these filters.",
                })
              : devices.data?.length === 0
                ? formatMessage({
                    id: "page.alarms.list.emptyMesh",
                    defaultMessage: "No devices registered on this mesh yet.",
                  })
                : formatMessage({
                    id: "page.alarms.list.configured.empty",
                    defaultMessage: "No alarms set on this mesh yet. Add one with New alarm.",
                  })
          }
        />
      </ListFrame>
      <DialogPresence>
        {editing?.watched ? (
          <AlarmDetectorsDialog
            deviceUuid={editing.deviceUuid}
            channel={editing.watched.measurement_type.channel}
            label={`${editing.channelName}, ${editing.deviceName}`}
            onClose={() => setEditing(null)}
          />
        ) : editing?.device ? (
          <DeviceSettingsDialog device={editing.device} onClose={() => setEditing(null)} />
        ) : null}
      </DialogPresence>
    </>
  );
}
