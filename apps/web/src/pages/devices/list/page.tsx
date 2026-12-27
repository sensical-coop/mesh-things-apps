import type { DeviceRead } from "@mtt/contracts";
import { PAGE_SIZE, useTableView } from "@mtt/ui/hooks/use-table-view";
import { createFilterOperators } from "@mtt/ui/vendor/reui/filters/filters-operators";
import type { FilterOperator } from "@mtt/ui/vendor/reui/filters/filters-types";
import { RiNodeTree, RiPulseLine, RiUserLine } from "@remixicon/react";
import { legacyCreateColumnHelper } from "@tanstack/react-table/legacy";
import { useMemo, useState } from "react";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { DataTable } from "@/components/data-table";
import { ListFrame } from "@/components/list-frame";
import { LoadError } from "@/components/load-error";
import { RefreshedHint } from "@/components/refreshed-hint";
import { SmartFilterToolbar } from "@/components/smart-filter-toolbar";
import { useOwnerDirectory } from "@/features/auth/use-owner-directory";
import { deviceListParams } from "@/features/device/list-params";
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
import { useTranslatedFilterOperatorLabels } from "@/hooks/use-translated-filter-operator-labels";

type DeviceRow = DeviceRead & { meshLabel: string; ownerId: string };

const col = legacyCreateColumnHelper<DeviceRow>();

const ownerOfRow = (row: DeviceRow): string => row.ownerId;

function LiveCell({ device }: { device: DeviceRead }): ReactElement {
  return <LiveLabel live={useClock(() => isDeviceLive(device))} />;
}

export function DevicesPage(): ReactElement {
  const { formatMessage } = useIntl();
  const filterOperatorLabels = useTranslatedFilterOperatorLabels();
  const [settingsDevice, setSettingsDevice] = useState<DeviceRow | null>(null);
  const { me, isOperator, isSuperuser, ownerLabel } = useOwnerDirectory();
  const meshes = useMeshesQuery();
  const meshOptions = useMemo(
    () => (meshes.data ?? []).map((mesh) => ({ value: mesh.id, label: meshTitle(mesh) })),
    [meshes.data],
  );
  const deviceSpecs = useDeviceFilterSpecs();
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
      { ...deviceSpecs.label, operators: operators.text },
      {
        key: "mesh_id",
        urlKey: "mesh_id",
        label: formatMessage({ id: "page.devices.list.filters.mesh", defaultMessage: "Mesh" }),
        type: "select",
        operators: operators.mesh,
        options: meshOptions,
      },
      { ...deviceSpecs.is_gateway, operators: operators.boolean },
      { ...deviceSpecs.is_allowed, operators: operators.boolean },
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
      ...deviceSpecs.telemetry_variant.map((spec) => ({ ...spec, operators: operators.telemetry })),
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
    [meshOptions, deviceSpecs, operators, formatMessage, isOperator],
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
        <LoadError query={devices} className="px-5 py-4">
          {formatMessage({ id: "page.devices.list.inventory.error", defaultMessage: "Devices didn't load." })}
        </LoadError>
        {devices.error && !devices.data ? null : (
          <DataTable
            id="devices"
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
