import type { DeviceRead } from "@mtt/contracts";
import { listQueryBoolean, matchesListQuery } from "@mtt/contracts/list-filter";
import { DataTable } from "@mtt/ui/components/data-table";
import {
  RiCodeSSlashLine,
  RiCpuLine,
  RiLock2Line,
  RiNodeTree,
  RiPulseLine,
  RiRouterLine,
  RiTimeLine,
  RiUserLine,
} from "@remixicon/react";
import { Link } from "@tanstack/react-router";
import { legacyCreateColumnHelper } from "@tanstack/react-table/legacy";
import { parseAsStringLiteral, useQueryState } from "nuqs";
import { useMemo, useState } from "react";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { ListFrame } from "@/components/list-frame";
import { LoadError } from "@/components/load-error";
import { RefreshedHint } from "@/components/refreshed-hint";
import { RelativeTime } from "@/components/relative-time";
import { SmartFilterToolbar } from "@/components/smart-filter-toolbar";
import { canArchiveDevice } from "@/features/archive/model";
import { useOwnerDirectory } from "@/features/auth/use-owner-directory";
import {
  byRadioState,
  deviceLastSeen,
  deviceTitle,
  isDeviceLive,
  RADIO_FILTERS,
  silentFirst,
} from "@/features/device/model";
import { useDevicesQuery } from "@/features/device/queries";
import { DeviceAllowedLabel } from "@/features/device/ui/allowed-label";
import { DeviceRowActions } from "@/features/device/ui/device-row-actions";
import { DeviceFirmwareCell } from "@/features/device/ui/firmware-cell";
import { DeviceKindLabel } from "@/features/device/ui/kind-label";
import { LiveLabel } from "@/features/device/ui/live-label";
import { DeviceRadioFilter } from "@/features/device/ui/radio-filter";
import { DeviceSettingsDialog } from "@/features/device/ui/settings-dialog";
import { useBulkAllow } from "@/features/device/use-bulk-allow";
import { useTelemetryVariantOptions } from "@/features/device/use-telemetry-variant-options";
import { canEditMesh, meshTitle } from "@/features/mesh/model";
import { useMeshesQuery } from "@/features/mesh/queries";
import { useDataTableLabels } from "@/hooks/use-data-table-labels";
import { useSmartFilters } from "@/hooks/use-smart-filters";
import type { FilterSpec } from "@/hooks/use-smart-filters";
import { useTranslatedFilterLabels } from "@/hooks/use-translated-filter-labels";
import { useTranslatedFilterOperatorLabels } from "@/hooks/use-translated-filter-operator-labels";
import { routes } from "@/router";

type DeviceRow = DeviceRead & { meshLabel: string; ownerId: string; live: boolean };

const col = legacyCreateColumnHelper<DeviceRow>();

export function DevicesPage(): ReactElement {
  const { formatMessage } = useIntl();
  const filterLabels = useTranslatedFilterLabels();
  const filterOperatorLabels = useTranslatedFilterOperatorLabels();
  const tableLabels = useDataTableLabels();
  const [settingsDevice, setSettingsDevice] = useState<DeviceRow | null>(null);
  const { me, isOperator, isSuperuser, meId, ownerName } = useOwnerDirectory();
  const meshes = useMeshesQuery();
  const meshOptions = useMemo(
    () => (meshes.data ?? []).map((mesh) => ({ value: mesh.id, label: meshTitle(mesh) })),
    [meshes.data],
  );
  const variantOptions = useTelemetryVariantOptions();
  const bulkAllow = useBulkAllow<DeviceRow>((row) => canEditMesh({ owner_id: row.ownerId }, me));
  const specs = useMemo<Array<FilterSpec>>(
    () => [
      {
        key: "label",
        urlKey: "label",
        label: formatMessage({ id: "page.devices.list.filters.label", defaultMessage: "Label" }),
        type: "text",
      },
      {
        key: "mesh_id",
        urlKey: "mesh_id",
        label: formatMessage({ id: "page.devices.list.filters.mesh", defaultMessage: "Mesh" }),
        type: "select",
        options: meshOptions,
      },
      {
        key: "is_gateway",
        urlKey: "is_gateway",
        label: formatMessage({ id: "page.devices.list.filters.role", defaultMessage: "Role" }),
        type: "select",
        options: [
          {
            value: "true",
            label: formatMessage({ id: "page.devices.list.filters.roleGateway", defaultMessage: "Gateway" }),
          },
          {
            value: "false",
            label: formatMessage({ id: "page.devices.list.filters.roleNode", defaultMessage: "Node" }),
          },
        ],
      },
      {
        key: "is_allowed",
        urlKey: "is_allowed",
        label: formatMessage({ id: "page.devices.list.filters.allowed", defaultMessage: "Allowed" }),
        type: "select",
        options: [
          {
            value: "true",
            label: formatMessage({ id: "page.devices.list.filters.allowedTrue", defaultMessage: "Allowed" }),
          },
          {
            value: "false",
            label: formatMessage({ id: "page.devices.list.filters.allowedFalse", defaultMessage: "Blocked" }),
          },
        ],
      },
      {
        key: "has_postprocessing",
        urlKey: "has_postprocessing",
        label: formatMessage({ id: "page.devices.list.filters.blueprint", defaultMessage: "Blueprint" }),
        type: "select",
        options: [
          {
            value: "true",
            label: formatMessage({
              id: "page.devices.list.filters.blueprintTrue",
              defaultMessage: "With blueprint",
            }),
          },
          {
            value: "false",
            label: formatMessage({
              id: "page.devices.list.filters.blueprintFalse",
              defaultMessage: "Without blueprint",
            }),
          },
        ],
      },
      ...(variantOptions.length
        ? [
            {
              key: "telemetry_variant",
              urlKey: "telemetry",
              label: formatMessage({ id: "page.devices.list.filters.telemetry", defaultMessage: "Telemetry" }),
              type: "multiselect" as const,
              options: variantOptions,
            },
          ]
        : []),
      // Only the owner (or a superuser) sees a device's setting, and only operators store devices.
      ...(isOperator
        ? [
            {
              key: "archive_enabled",
              urlKey: "s3",
              label: formatMessage({ id: "page.devices.list.filters.s3", defaultMessage: "S3 storage" }),
              type: "select" as const,
              options: [
                { value: "true", label: formatMessage({ id: "page.devices.list.filters.s3On", defaultMessage: "On" }) },
                {
                  value: "false",
                  label: formatMessage({ id: "page.devices.list.filters.s3Off", defaultMessage: "Off" }),
                },
              ],
            },
          ]
        : []),
    ],
    [meshOptions, variantOptions, formatMessage, isOperator],
  );
  const filters = useSmartFilters({ specs });
  // The API only takes bare values, and rows don't say whether a blueprint is attached,
  // so that one filter goes to the server; the rest run on the loaded rows, like meshes.
  const hasPostprocessing = listQueryBoolean(filters.queryString, "has_postprocessing");
  const devices = useDevicesQuery(
    hasPostprocessing === undefined ? undefined : { has_postprocessing: hasPostprocessing },
    { refresh: true },
  );
  const rows = useMemo<Array<DeviceRow>>(() => {
    const meshNames = new Map((meshes.data ?? []).map((m) => [m.id, meshTitle(m)]));
    const meshOwners = new Map((meshes.data ?? []).map((m) => [m.id, m.owner_id]));
    return silentFirst(devices.data ?? [], devices.dataUpdatedAt).map((device) => ({
      ...device,
      meshLabel: meshNames.get(device.mesh_id) ?? device.mesh_id,
      ownerId: meshOwners.get(device.mesh_id) ?? "",
      live: isDeviceLive(device, devices.dataUpdatedAt),
    }));
  }, [devices.data, devices.dataUpdatedAt, meshes.data]);
  const [radio, setRadio] = useQueryState("radio", parseAsStringLiteral(RADIO_FILTERS).withDefault("all"));
  const matching = rows.filter((row) =>
    matchesListQuery((field) => {
      switch (field) {
        case "label":
          return deviceTitle(row);
        case "mesh_id":
          return row.mesh_id;
        case "is_gateway":
          return String(row.is_gateway);
        case "is_allowed":
          return String(row.is_allowed);
        case "telemetry_variant":
          return row.telemetry_variant_ids;
        // Devices whose setting the API doesn't send match neither On nor Off.
        case "archive_enabled":
          return row.archive_enabled === undefined ? "" : String(row.archive_enabled);
        default:
          return undefined;
      }
    }, filters.queryString),
  );
  // Counted over the other filters, so each number is what choosing it would show.
  const byRadio = byRadioState(matching);
  // Devices on public meshes can belong to someone else, so say whose.
  const showOwner = isSuperuser || rows.some((row) => row.ownerId !== meId);

  // Allowed is the norm, so the column is there only when a device is blocked.
  const showAccess = rows.some((row) => !row.is_allowed);
  const columns = useMemo(
    () => [
      col.accessor((row) => deviceTitle(row), {
        id: "device",
        header: formatMessage({ id: "page.devices.list.columns.device", defaultMessage: "Device" }),
        size: 220,
        meta: { icon: RiRouterLine },
        cell: (info) => (
          <Link
            to={routes.device}
            params={{ deviceUuid: info.row.original.uuid }}
            className="oa-row-link rounded-full outline-hidden hover:underline hover:underline-offset-2 focus-visible:ring-2 focus-visible:ring-border-focus-ring"
          >
            {info.getValue()}
          </Link>
        ),
      }),
      col.accessor("meshLabel", {
        header: formatMessage({ id: "page.devices.list.columns.mesh", defaultMessage: "Mesh" }),
        meta: { icon: RiNodeTree },
        cell: (info) => <span className="text-text-secondary">{info.getValue()}</span>,
      }),
      col.accessor("is_gateway", {
        header: formatMessage({ id: "page.devices.list.columns.role", defaultMessage: "Role" }),
        size: 130,
        meta: { icon: RiCpuLine, card: false },
        cell: (info) => <DeviceKindLabel isGateway={info.getValue()} />,
      }),
      col.accessor("firmware_version", {
        header: formatMessage({ id: "page.devices.list.columns.firmware", defaultMessage: "Firmware" }),
        size: 130,
        meta: { icon: RiCodeSSlashLine, card: false },
        cell: (info) => <DeviceFirmwareCell device={info.row.original} />,
      }),
      ...(showOwner
        ? [
            col.accessor(
              (row) =>
                row.ownerId === meId
                  ? formatMessage(
                      { id: "common.ownerColumn.me", defaultMessage: "{name} (me)" },
                      { name: ownerName(row.ownerId) },
                    )
                  : ownerName(row.ownerId),
              {
                id: "owner",
                header: formatMessage({ id: "page.devices.list.columns.owner", defaultMessage: "Owner" }),
                meta: { icon: RiUserLine, card: false },
                cell: (info) => <span className="text-text-secondary">{info.getValue()}</span>,
              },
            ),
          ]
        : []),
      col.accessor("live", {
        header: formatMessage({ id: "page.devices.list.columns.status", defaultMessage: "Status" }),
        size: 120,
        meta: { icon: RiPulseLine },
        cell: (info) => <LiveLabel live={info.getValue()} />,
      }),
      col.accessor(deviceLastSeen, {
        id: "last_seen",
        header: formatMessage({ id: "page.devices.list.columns.lastSeen", defaultMessage: "Last seen" }),
        size: 150,
        meta: { icon: RiTimeLine },
        cell: (info) => (
          <span className="text-text-secondary">
            <RelativeTime iso={info.getValue()} />
          </span>
        ),
      }),
      ...(showAccess
        ? [
            col.accessor("is_allowed", {
              header: formatMessage({ id: "page.devices.list.columns.access", defaultMessage: "Access" }),
              size: 130,
              meta: { icon: RiLock2Line },
              cell: (info) =>
                info.getValue() ? (
                  <span className="text-text-secondary">
                    {formatMessage({ id: "page.devices.list.filters.allowedTrue", defaultMessage: "Allowed" })}
                  </span>
                ) : (
                  <DeviceAllowedLabel allowed={false} />
                ),
            }),
          ]
        : []),
      col.display({
        id: "open",
        enableSorting: false,
        size: 80,
        meta: { align: "end", pinned: true },
        header: () => (
          <span className="sr-only">
            {formatMessage({ id: "page.devices.list.columns.actions", defaultMessage: "Actions" })}
          </span>
        ),
        cell: ({ row }) => (
          <DeviceRowActions
            device={row.original}
            canEdit={canEditMesh({ owner_id: row.original.ownerId }, me)}
            canArchive={canArchiveDevice(row.original, me, row.original.ownerId)}
            onSettings={() => setSettingsDevice(row.original)}
          />
        ),
      }),
    ],
    [formatMessage, me, meId, ownerName, showAccess, showOwner],
  );

  return (
    <>
      <ListFrame
        title={formatMessage({ id: "page.devices.list.title", defaultMessage: "Devices" })}
        action={<RefreshedHint at={devices.dataUpdatedAt} />}
        toolbar={
          <>
            <SmartFilterToolbar filters={filters} labels={filterLabels} operatorLabels={filterOperatorLabels} />
            <DeviceRadioFilter
              counts={
                devices.data && {
                  all: byRadio.all.length,
                  live: byRadio.live.length,
                  silent: byRadio.silent.length,
                }
              }
              value={radio}
              onChange={(next) => void setRadio(next)}
            />
          </>
        }
      >
        <LoadError query={devices} className="px-5 py-4">
          {formatMessage({ id: "page.devices.list.inventory.error", defaultMessage: "Devices didn't load." })}
        </LoadError>
        {devices.error && !devices.data ? null : (
          <DataTable
            id="devices"
            {...tableLabels}
            data={devices.data && byRadio[radio]}
            columns={columns}
            getRowId={(row) => row.uuid}
            pageResetKey={`${radio}?${filters.queryString}`}
            selection={bulkAllow.selection}
            empty={
              filters.active || radio !== "all"
                ? formatMessage({
                    id: "page.devices.list.empty.filtered",
                    defaultMessage: "No devices match these filters.",
                  })
                : formatMessage({
                    id: "page.devices.list.empty.default",
                    defaultMessage: "No devices yet. Register a device in a mesh.",
                  })
            }
          />
        )}
      </ListFrame>
      {bulkAllow.dialog}
      {settingsDevice ? (
        <DeviceSettingsDialog device={settingsDevice} open onClose={() => setSettingsDevice(null)} />
      ) : null}
    </>
  );
}
