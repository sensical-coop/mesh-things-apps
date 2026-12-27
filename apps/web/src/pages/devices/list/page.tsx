import type { DeviceRead } from "@mtt/contracts";
import { lastPageOf, useTableView } from "@mtt/ui/hooks/use-table-view";
import { RiNodeTree, RiPulseLine, RiUserLine } from "@remixicon/react";
import { legacyCreateColumnHelper } from "@tanstack/react-table/legacy";
import { useMemo, useState } from "react";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { DataTable } from "@/components/data-table";
import { DialogPresence } from "@/components/dialog-presence";
import { ListFrame } from "@/components/list-frame";
import { RefreshedHint } from "@/components/refreshed-hint";
import { SmartFilterToolbar } from "@/components/smart-filter-toolbar";
import { useOwnerDirectory } from "@/features/auth/use-owner-directory";
import { DEVICE_LIST_OPERATORS, deviceListParams } from "@/features/device/list-params";
import { isDeviceLive } from "@/features/device/model";
import { useDevicesPageQuery } from "@/features/device/queries";
import { LiveLabel } from "@/features/device/ui/live-label";
import { DeviceSettingsDialog } from "@/features/device/ui/settings-dialog";
import { useBulkAllow } from "@/features/device/use-bulk-allow";
import { useDeviceColumns } from "@/features/device/use-device-columns";
import { useDeviceFilterSpecs } from "@/features/device/use-device-filter-specs";
import { canEditMesh, meshTitle } from "@/features/mesh/model";
import { useMeshesQuery } from "@/features/mesh/queries";
import { useClock } from "@/hooks/use-relative";
import { useSmartFilters } from "@/hooks/use-smart-filters";
import type { FilterSpec } from "@/hooks/use-smart-filters";

type DeviceRow = DeviceRead & { meshLabel: string; ownerId: string };

const col = legacyCreateColumnHelper<DeviceRow>();

const ownerOfRow = (row: DeviceRow): string => row.ownerId;

function LiveCell({ device }: { device: DeviceRead }): ReactElement {
  return <LiveLabel live={useClock(() => isDeviceLive(device))} />;
}

export function DevicesPage(): ReactElement {
  const { formatMessage } = useIntl();
  const [settingsDevice, setSettingsDevice] = useState<DeviceRow | null>(null);
  const { me, isOperator, isSuperuser, ownerLabel } = useOwnerDirectory();
  const meshes = useMeshesQuery();
  const meshOptions = useMemo(
    () => (meshes.data ?? []).map((mesh) => ({ value: mesh.id, label: meshTitle(mesh) })),
    [meshes.data],
  );
  const deviceSpecs = useDeviceFilterSpecs();
  const bulkAllow = useBulkAllow<DeviceRow>((row) => canEditMesh({ owner_id: row.ownerId }, me));
  const specs = useMemo<Array<FilterSpec>>(
    () => [
      deviceSpecs.label,
      {
        key: "mesh_id",
        label: formatMessage({ id: "page.devices.list.filters.mesh", defaultMessage: "Mesh" }),
        type: "select",
        options: meshOptions,
      },
      deviceSpecs.is_gateway,
      deviceSpecs.is_allowed,
      {
        key: "has_postprocessing",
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
      ...deviceSpecs.telemetry_variant,
      // Only the owner (or a superuser) sees a device's setting, and only operators store devices.
      ...(isOperator
        ? [
            {
              key: "archive_enabled",
              urlKey: "s3",
              label: formatMessage({ id: "page.devices.list.filters.s3", defaultMessage: "S3 storage" }),
              type: "select" as const,
              options: [
                {
                  value: "true",
                  label: formatMessage({ id: "page.devices.list.filters.s3On", defaultMessage: "On" }),
                },
                {
                  value: "false",
                  label: formatMessage({ id: "page.devices.list.filters.s3Off", defaultMessage: "Off" }),
                },
              ],
            },
          ]
        : []),
    ],
    [meshOptions, deviceSpecs, formatMessage, isOperator],
  );
  const filters = useSmartFilters({ specs, operators: DEVICE_LIST_OPERATORS });
  const view = useTableView(filters.appliedKey);
  const devices = useDevicesPageQuery(deviceListParams(filters.applied, view));
  const total = devices.data?.count ?? 0;
  // Devices can go while the last page is open: ask for the one that is last now.
  const lastPage = lastPageOf(total);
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
  const showOwner = isSuperuser || (meshes.data ?? []).some((mesh) => mesh.owner_id !== me?.id);
  // Only who manages a mesh sees its blocked devices, and can block them.
  const managesSome = (meshes.data ?? []).some((mesh) => canEditMesh(mesh, me));
  const shared = useDeviceColumns<DeviceRow>({ sortable: false, ownerOf: ownerOfRow, onSettings: setSettingsDevice });
  const columns = useMemo(
    () => [
      shared.device,
      col.accessor("meshLabel", {
        enableSorting: false,
        header: formatMessage({ id: "page.devices.list.columns.mesh", defaultMessage: "Mesh" }),
        meta: { icon: RiNodeTree },
        cell: (info) => <span className="text-text-secondary">{info.getValue()}</span>,
      }),
      shared.role,
      shared.firmware,
      ...(showOwner
        ? [
            col.accessor((row) => ownerLabel(row.ownerId), {
              id: "owner",
              enableSorting: false,
              header: formatMessage({ id: "page.devices.list.columns.owner", defaultMessage: "Owner" }),
              meta: { icon: RiUserLine, card: false },
              cell: (info) => <span className="text-text-secondary">{info.getValue()}</span>,
            }),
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
      shared.lastSeen,
      ...(managesSome ? [shared.access] : []),
      shared.actions("open"),
    ],
    [formatMessage, ownerLabel, managesSome, showOwner, shared],
  );

  return (
    <>
      <ListFrame
        title={formatMessage({ id: "page.devices.list.title", defaultMessage: "Devices" })}
        action={<RefreshedHint at={devices.dataUpdatedAt} />}
        toolbar={<SmartFilterToolbar filters={filters} />}
      >
        <DataTable
          id="devices"
          query={devices}
          loadError={formatMessage({ id: "page.devices.list.inventory.error", defaultMessage: "Devices didn't load." })}
          data={loading ? undefined : rows}
          columns={columns}
          getRowId={(row) => row.uuid}
          remote={{ view, total, pending: devices.isPlaceholderData }}
          selection={managesSome ? bulkAllow.selection : undefined}
          empty={
            filters.applied.length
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
      </ListFrame>
      {bulkAllow.dialog}
      <DialogPresence>
        {settingsDevice ? (
          <DeviceSettingsDialog device={settingsDevice} onClose={() => setSettingsDevice(null)} />
        ) : null}
      </DialogPresence>
    </>
  );
}
