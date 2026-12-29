import type { AlarmRule, DeviceRead } from "@mtt/contracts";
import { DropdownMenuItem } from "@mtt/ui/vendor/shadcn/dropdown-menu";
import {
  RiAlarmWarningLine,
  RiCpuLine,
  RiDeleteBinLine,
  RiEditLine,
  RiErrorWarningLine,
  RiPauseLine,
  RiPlayLine,
  RiPulseLine,
  RiText,
  RiToggleLine,
} from "@remixicon/react";
import { legacyCreateColumnHelper } from "@tanstack/react-table/legacy";
import { useState } from "react";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { actionsColumn } from "@/components/actions-column";
import { DataTable } from "@/components/data-table";
import { DialogPresence } from "@/components/dialog-presence";
import { ErrorCopy } from "@/components/error-copy";
import { ListFrame } from "@/components/list-frame";
import type { LoadErrorProps } from "@/components/load-error";
import { RowLink } from "@/components/row-link";
import { RowMenu } from "@/components/row-menu";
import { SmartFilterToolbar } from "@/components/smart-filter-toolbar";
import { StateLabel } from "@/components/state-label";
import { configuredAlarms } from "@/features/alarm/model";
import type { ConfiguredAlarm } from "@/features/alarm/model";
import { AlarmChannelLabel } from "@/features/alarm/ui/alarm-channel-label";
import { AlarmRuleDialog } from "@/features/alarm/ui/alarm-rule-dialog";
import { DeleteAlarmDialog } from "@/features/alarm/ui/delete-alarm-dialog";
import { SeverityLabel } from "@/features/alarm/ui/severity-label";
import { useAlarmFilterSpecs } from "@/features/alarm/use-alarm-filter-specs";
import type { AlarmFilterRow } from "@/features/alarm/use-alarm-filter-specs";
import { useRuleCondition } from "@/features/alarm/use-rule-condition";
import { useSeverityName } from "@/features/alarm/use-severity-name";
import { useToggleAlarm } from "@/features/alarm/use-toggle-alarm";
import { deviceTitle } from "@/features/device/model";
import { useMeasurementName } from "@/hooks/use-measurement-name";
import { useSmartFilters } from "@/hooks/use-smart-filters";
import { withReason } from "@/lib/api-errors";
import { routes } from "@/router";

type Query<T> = Omit<LoadErrorProps["query"], "data"> & { data: Array<T> | undefined };
type ConfiguredRow = ConfiguredAlarm & AlarmFilterRow & { condition: string };

const col = legacyCreateColumnHelper<ConfiguredRow>();

export type ConfiguredAlarmsProps = { devices: Query<DeviceRead>; rules: Query<AlarmRule> };

/** Every alarm set on a mesh, each with the way to change, pause or delete it. */
export function ConfiguredAlarms({ devices, rules }: ConfiguredAlarmsProps): ReactElement {
  const { formatMessage } = useIntl();
  const measurementName = useMeasurementName();
  const ruleCondition = useRuleCondition();
  const severityName = useSeverityName();
  const [dialog, setDialog] = useState<{ kind: "edit" | "delete"; row: ConfiguredRow } | null>(null);
  // A save can finish after its dialog was dismissed, and must not close one opened since.
  const closeDialog = () => setDialog((current) => (current === dialog ? null : current));
  const { toggle, isPending: isToggling, error: toggleError } = useToggleAlarm();

  const rows: Array<ConfiguredRow> | undefined =
    rules.data && devices.data
      ? configuredAlarms(rules.data, devices.data).map(({ rule, device }) => ({
          rule,
          device,
          deviceName: device ? deviceTitle(device) : "",
          channelName: rule.channel
            ? measurementName(rule.channel, rule.measurement_type?.display_name)
            : formatMessage({ id: "page.alarms.list.wholeDevice", defaultMessage: "Whole device" }),
          detector: rule.detector,
          severity: rule.severity,
          condition: ruleCondition(rule),
        }))
      : undefined;
  const filters = useSmartFilters<AlarmFilterRow>({ specs: useAlarmFilterSpecs() });
  const describe = ({ rule, deviceName, channelName, condition }: ConfiguredRow) =>
    [deviceName, channelName, rule.name, condition, severityName(rule.severity)].filter(Boolean).join(", ");

  const columns = [
    col.accessor("deviceName", {
      header: formatMessage({ id: "page.alarms.list.columns.device", defaultMessage: "Device" }),
      size: 200,
      meta: { icon: RiCpuLine },
      cell: ({ row: { original } }) => (
        <RowLink to={routes.device} params={{ deviceUuid: original.rule.device_uuid }}>
          {original.deviceName}
        </RowLink>
      ),
    }),
    col.accessor("channelName", {
      header: formatMessage({ id: "page.alarms.list.columns.channel", defaultMessage: "Channel" }),
      size: 200,
      meta: { icon: RiPulseLine },
      cell: ({ row: { original } }) => (
        <AlarmChannelLabel channel={original.rule.channel} name={original.channelName} />
      ),
    }),
    col.accessor((row) => row.rule.name, {
      id: "name",
      header: formatMessage({ id: "page.alarms.list.columns.name", defaultMessage: "Name" }),
      size: 190,
      meta: { icon: RiText },
      cell: ({ getValue }) =>
        getValue() || (
          <span className="text-text-tertiary">
            {formatMessage({ id: "common.format.emDash", defaultMessage: "—" })}
          </span>
        ),
    }),
    col.accessor("condition", {
      header: formatMessage({ id: "page.alarms.list.columns.condition", defaultMessage: "Condition" }),
      size: 240,
      meta: { icon: RiAlarmWarningLine },
      cell: ({ getValue }) => <span className="tabular-nums">{getValue()}</span>,
    }),
    col.accessor("severity", {
      header: formatMessage({ id: "page.alarms.list.columns.severity", defaultMessage: "Severity" }),
      size: 130,
      meta: { icon: RiErrorWarningLine },
      cell: ({ row: { original } }) => <SeverityLabel severity={original.rule.severity} />,
    }),
    col.accessor((row) => row.rule.is_enabled, {
      id: "state",
      header: formatMessage({ id: "page.alarms.list.columns.state", defaultMessage: "State" }),
      size: 120,
      meta: { icon: RiToggleLine },
      cell: ({ getValue }) =>
        getValue() ? (
          <StateLabel tone="success">
            {formatMessage({ id: "page.alarms.list.state.active", defaultMessage: "Active" })}
          </StateLabel>
        ) : (
          <StateLabel>{formatMessage({ id: "page.alarms.list.state.paused", defaultMessage: "Paused" })}</StateLabel>
        ),
    }),
    col.display({
      ...actionsColumn(formatMessage),
      id: "actions",
      cell: ({ row: { original } }) => {
        const { rule } = original;
        return (
          <RowMenu name={describe(original)}>
            <DropdownMenuItem onClick={() => setDialog({ kind: "edit", row: original })}>
              <RiEditLine aria-hidden />
              {formatMessage({ id: "page.alarms.list.actions.edit", defaultMessage: "Edit" })}
            </DropdownMenuItem>
            <DropdownMenuItem disabled={isToggling} onClick={() => toggle(rule)}>
              {rule.is_enabled ? <RiPauseLine aria-hidden /> : <RiPlayLine aria-hidden />}
              {rule.is_enabled
                ? formatMessage({ id: "page.alarms.list.actions.pause", defaultMessage: "Pause" })
                : formatMessage({ id: "page.alarms.list.actions.resume", defaultMessage: "Resume" })}
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => setDialog({ kind: "delete", row: original })}>
              <RiDeleteBinLine aria-hidden />
              {formatMessage({ id: "page.alarms.list.actions.delete", defaultMessage: "Delete" })}
            </DropdownMenuItem>
          </RowMenu>
        );
      },
    }),
  ];

  return (
    <>
      {toggleError ? (
        <div className="mb-4">
          <ErrorCopy>
            {withReason(
              formatMessage({ id: "page.alarms.list.toggleError", defaultMessage: "The alarm was not changed." }),
              toggleError,
            )}
          </ErrorCopy>
        </div>
      ) : null}
      <ListFrame
        heading="h2"
        title={formatMessage({ id: "page.alarms.list.configured.title", defaultMessage: "Configured alarms" })}
        description={formatMessage({
          id: "page.alarms.list.configured.description",
          defaultMessage: "What is watched on this mesh, and when it alerts.",
        })}
        toolbar={<SmartFilterToolbar filters={filters} />}
      >
        <DataTable
          id="configured-alarms"
          query={rules.isError ? rules : devices}
          loadError={formatMessage({
            id: "page.alarms.list.configured.error",
            defaultMessage: "The configured alarms didn't load.",
          })}
          data={rows?.filter(filters.matches)}
          columns={columns}
          getRowId={(row) => row.rule.id}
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
        {dialog?.kind === "edit" && devices.data ? (
          <AlarmRuleDialog devices={devices.data} rule={dialog.row.rule} onClose={closeDialog} />
        ) : null}
      </DialogPresence>
      <DialogPresence>
        {dialog?.kind === "delete" ? (
          <DeleteAlarmDialog rule={dialog.row.rule} label={describe(dialog.row)} onClose={closeDialog} />
        ) : null}
      </DialogPresence>
    </>
  );
}
