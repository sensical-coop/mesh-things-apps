import type { DeviceRead } from "@mtt/contracts";
import { DataTable } from "@mtt/ui/components/data-table";
import { PAGE_SIZE, useTableView } from "@mtt/ui/hooks/use-table-view";
import { createFilterOperators } from "@mtt/ui/vendor/reui/filters/filters-operators";
import type { FilterOperator } from "@mtt/ui/vendor/reui/filters/filters-types";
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
import { deviceListParams } from "@/features/device/list-params";
import { deviceLastSeen, deviceTitle, isDeviceLive } from "@/features/device/model";
import { useDevicesPageQuery } from "@/features/device/queries";
import { DeviceAllowedLabel } from "@/features/device/ui/allowed-label";
import { DeviceRowActions } from "@/features/device/ui/device-row-actions";
import { DeviceFirmwareCell } from "@/features/device/ui/firmware-cell";
import { DeviceKindLabel } from "@/features/device/ui/kind-label";
import { LiveLabel } from "@/features/device/ui/live-label";
import { DeviceSettingsDialog } from "@/features/device/ui/settings-dialog";
import { useBulkAllow } from "@/features/device/use-bulk-allow";
import { useTelemetryVariantOptions } from "@/features/device/use-telemetry-variant-options";
import { canEditMesh, meshTitle } from "@/features/mesh/model";
import { useMeshesQuery } from "@/features/mesh/queries";
import { useDataTableLabels } from "@/hooks/use-data-table-labels";
import { useClock } from "@/hooks/use-relative";
import { useSmartFilters } from "@/hooks/use-smart-filters";
import type { FilterSpec } from "@/hooks/use-smart-filters";
import { useTranslatedFilterLabels } from "@/hooks/use-translated-filter-labels";
import { useTranslatedFilterOperatorLabels } from "@/hooks/use-translated-filter-operator-labels";
import { routes } from "@/router";

type DeviceRow = DeviceRead & { meshLabel: string; ownerId: string };

const col = legacyCreateColumnHelper<DeviceRow>();

function LiveCell({ device }: { device: DeviceRead }): ReactElement {
  return <LiveLabel live={useClock(() => isDeviceLive(device))} />;
}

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
  // Only what the API can filter by.
  const operators = useMemo(() => {
    const all = createFilterOperators(filterOperatorLabels);
    const pick = (from: Array<FilterOperator>, ...values: Array<string>) =>
      from.filter((operator) => values.includes(operator.value));
    return {
      text: pick(all.text, "contains"),
      mesh: pick(all.select, "is", "is_not", "is_any_of", "is_none_of"),
      boolean: pick(all.select, "is", "is_not"),
      telemetry: pick(all.multiselect, "has_any_of", "has_all_of", "has_none_of"),
    };
  }, [filterOperatorLabels]);
  const specs = useMemo<Array<FilterSpec>>(
    () => [
      {
        key: "label",
        urlKey: "label",
        label: formatMessage({ id: "page.devices.list.filters.label", defaultMessage: "Label" }),
        type: "text",
        operators: operators.text,
      },
      {
        key: "mesh_id",
        urlKey: "mesh_id",
        label: formatMessage({ id: "page.devices.list.filters.mesh", defaultMessage: "Mesh" }),
        type: "select",
        operators: operators.mesh,
        options: meshOptions,
      },
      {
        key: "is_gateway",
        urlKey: "is_gateway",
        label: formatMessage({ id: "page.devices.list.filters.role", defaultMessage: "Role" }),
        type: "select",
        operators: operators.boolean,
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
        operators: operators.boolean,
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
        operators: operators.boolean,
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
              operators: operators.telemetry,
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
              operators: operators.boolean,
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
    [meshOptions, variantOptions, operators, formatMessage, isOperator],
  );
  const filters = useSmartFilters({ specs });
  const view = useTableView(filters.queryString);
  const devices = useDevicesPageQuery(deviceListParams(filters.queryString, view));
  const total = devices.data?.count ?? 0;
  // Devices can go while the last page is open: ask for the one that is last now.
  const lastPage = Math.max(0, Math.ceil(total / PAGE_SIZE) - 1);
  if (devices.data && view.pageIndex > lastPage) {
    view.setPageIndex(lastPage);
  }
  const rows = useMemo<Array<DeviceRow>>(() => {
    const byId = new Map((meshes.data ?? []).map((mesh) => [mesh.id, mesh]));
    return (devices.data?.results ?? []).map((device) => {
      const mesh = byId.get(device.mesh_id);
      return { ...device, meshLabel: mesh ? meshTitle(mesh) : device.mesh_id, ownerId: mesh?.owner_id ?? "" };
    });
  }, [devices.data, meshes.data]);
  // An empty list on its way out would say there are no devices.
  const loading = !devices.data || (devices.isPlaceholderData && rows.length === 0);
  // The columns depend on the meshes, not on the rows, which are one page: they would come and go with it.
  // Devices on public meshes can belong to someone else, so say whose.
  const showOwner = isSuperuser || (meshes.data ?? []).some((mesh) => mesh.owner_id !== meId);
  // Only who manages a mesh sees its blocked devices, and can block them.
  const managesSome = (meshes.data ?? []).some((mesh) => canEditMesh(mesh, me));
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
        enableSorting: false,
        header: formatMessage({ id: "page.devices.list.columns.mesh", defaultMessage: "Mesh" }),
        meta: { icon: RiNodeTree },
        cell: (info) => <span className="text-text-secondary">{info.getValue()}</span>,
      }),
      col.accessor("is_gateway", {
        enableSorting: false,
        header: formatMessage({ id: "page.devices.list.columns.role", defaultMessage: "Role" }),
        size: 130,
        meta: { icon: RiCpuLine, card: false },
        cell: (info) => <DeviceKindLabel isGateway={info.getValue()} />,
      }),
      col.accessor("firmware_version", {
        enableSorting: false,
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
                enableSorting: false,
                header: formatMessage({ id: "page.devices.list.columns.owner", defaultMessage: "Owner" }),
                meta: { icon: RiUserLine, card: false },
                cell: (info) => <span className="text-text-secondary">{info.getValue()}</span>,
              },
            ),
          ]
        : []),
      col.display({
        id: "live",
        enableSorting: false,
        header: formatMessage({ id: "page.devices.list.columns.status", defaultMessage: "Status" }),
        size: 120,
        meta: { icon: RiPulseLine },
        cell: ({ row }) => <LiveCell device={row.original} />,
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
      ...(managesSome
        ? [
            col.accessor("is_allowed", {
              enableSorting: false,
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
    [formatMessage, me, meId, ownerName, managesSome, showOwner],
  );

  return (
    <>
      <ListFrame
        title={formatMessage({ id: "page.devices.list.title", defaultMessage: "Devices" })}
        action={<RefreshedHint at={devices.dataUpdatedAt} />}
        toolbar={<SmartFilterToolbar filters={filters} labels={filterLabels} operatorLabels={filterOperatorLabels} />}
      >
        <LoadError query={devices} className="px-5 py-4">
          {formatMessage({ id: "page.devices.list.inventory.error", defaultMessage: "Devices didn't load." })}
        </LoadError>
        {devices.error && !devices.data ? null : (
          <DataTable
            id="devices"
            {...tableLabels}
            data={loading ? undefined : rows}
            columns={columns}
            getRowId={(row) => row.uuid}
            remote={{ view, total, pending: devices.isPlaceholderData }}
            selection={managesSome ? bulkAllow.selection : undefined}
            empty={
              filters.queryString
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
