import type { DeviceRead } from "@mtt/contracts";
import { listQueryBoolean, matchesListQuery } from "@mtt/contracts/list-filter";
import { DataTable } from "@mtt/ui/components/data-table";
import {
  RiBroadcastLine,
  RiCodeSSlashLine,
  RiCpuLine,
  RiNodeTree,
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
import { RefreshedHint } from "@/components/refreshed-hint";
import { RouterButtonLink } from "@/components/router-button-link";
import { SettingsButton } from "@/components/settings-button";
import { SkeletonRows } from "@/components/skeleton-rows";
import { SmartFilterToolbar } from "@/components/smart-filter-toolbar";
import { canArchiveDevice } from "@/features/archive/model";
import { ArchiveButton } from "@/features/archive/ui/archive-button";
import { useOwnerDirectory } from "@/features/auth/use-owner-directory";
import { deviceLastSeen, deviceTitle, isDeviceLive, silentFirst } from "@/features/device/model";
import { useDevicesQuery } from "@/features/device/queries";
import { DeviceAllowedBadge } from "@/features/device/ui/allowed-badge";
import { DeviceFirmwareCell } from "@/features/device/ui/firmware-cell";
import { DeviceKindBadge } from "@/features/device/ui/kind-badge";
import { DeviceSettingsDialog } from "@/features/device/ui/settings-dialog";
import { DeviceSilentBadge } from "@/features/device/ui/silent-badge";
import { useTelemetryVariantOptions } from "@/features/device/use-telemetry-variant-options";
import { canEditMesh, meshTitle } from "@/features/mesh/model";
import { useMeshesQuery } from "@/features/mesh/queries";
import { useDataTableLabels } from "@/hooks/use-data-table-labels";
import { useFormatters } from "@/hooks/use-formatters";
import { useSmartFilters } from "@/hooks/use-smart-filters";
import type { FilterSpec } from "@/hooks/use-smart-filters";
import { useTranslatedFilterLabels } from "@/hooks/use-translated-filter-labels";
import { useTranslatedFilterOperatorLabels } from "@/hooks/use-translated-filter-operator-labels";
import { routes } from "@/router";

type DeviceRow = DeviceRead & { meshLabel: string; ownerId: string };

const col = legacyCreateColumnHelper<DeviceRow>();

export function DevicesPage(): ReactElement {
  const { formatMessage } = useIntl();
  const { formatLastSeen, formatWhen, toRelative } = useFormatters();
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
    }));
  }, [devices.data, devices.dataUpdatedAt, meshes.data]);
  const shownRows = rows.filter((row) =>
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
  // Devices on public meshes can belong to someone else, so say whose.
  const showOwner = isSuperuser || rows.some((row) => row.ownerId !== meId);

  const columns = useMemo(
    () => [
      col.accessor((row) => deviceTitle(row), {
        id: "device",
        header: formatMessage({ id: "page.devices.list.columns.device", defaultMessage: "Device" }),
        meta: { icon: RiRouterLine },
        cell: (info) => (
          <span className="flex items-center gap-2">
            <Link
              to={routes.device}
              params={{ deviceUuid: info.row.original.uuid }}
              className="rounded-full outline-hidden hover:text-accent-600 focus-visible:ring-2 focus-visible:ring-border-focus-ring"
            >
              {info.getValue()}
            </Link>
            <DeviceAllowedBadge allowed={info.row.original.is_allowed} />
          </span>
        ),
      }),
      col.accessor("meshLabel", {
        header: formatMessage({ id: "page.devices.list.columns.mesh", defaultMessage: "Mesh" }),
        meta: { icon: RiNodeTree },
        cell: (info) => <span className="text-text-secondary">{info.getValue()}</span>,
      }),
      col.accessor("is_gateway", {
        header: formatMessage({ id: "page.devices.list.columns.role", defaultMessage: "Role" }),
        meta: { icon: RiCpuLine },
        cell: (info) => <DeviceKindBadge isGateway={info.getValue()} />,
      }),
      col.accessor((row) => Number(isDeviceLive(row)), {
        id: "radio",
        header: formatMessage({ id: "page.devices.list.columns.radio", defaultMessage: "Radio" }),
        meta: { icon: RiBroadcastLine },
        cell: (info) => <DeviceSilentBadge device={info.row.original} />,
      }),
      col.accessor("firmware_version", {
        header: formatMessage({ id: "page.devices.list.columns.firmware", defaultMessage: "Firmware" }),
        meta: { icon: RiCodeSSlashLine },
        cell: (info) => <DeviceFirmwareCell device={info.row.original} />,
      }),
      ...(showOwner
        ? [
            col.accessor("ownerId", {
              id: "owner",
              header: formatMessage({ id: "page.devices.list.columns.owner", defaultMessage: "Owner" }),
              meta: { icon: RiUserLine },
              cell: (info) => (
                <span className="text-text-secondary">
                  {info.getValue() === meId
                    ? formatMessage(
                        { id: "common.ownerColumn.me", defaultMessage: "{name} (me)" },
                        { name: ownerName(info.getValue()) },
                      )
                    : ownerName(info.getValue())}
                </span>
              ),
            }),
          ]
        : []),
      col.accessor(deviceLastSeen, {
        id: "last_seen",
        header: formatMessage({ id: "page.devices.list.columns.lastSeen", defaultMessage: "Last seen" }),
        meta: { icon: RiTimeLine },
        // Relative only, to keep the row narrow; the exact time is in the tooltip.
        cell: (info) => {
          const seen = info.getValue();
          return (
            <span
              className="whitespace-nowrap text-text-secondary tabular-nums"
              title={seen ? formatWhen(seen) : undefined}
            >
              {seen ? (toRelative(seen) ?? formatWhen(seen)) : formatLastSeen(null)}
            </span>
          );
        },
      }),
      col.display({
        id: "open",
        enableSorting: false,
        meta: { align: "end" },
        header: () => (
          <span className="sr-only">
            {formatMessage({ id: "page.devices.list.columns.actions", defaultMessage: "Actions" })}
          </span>
        ),
        cell: ({ row }) => (
          <div className="flex justify-end gap-2 whitespace-nowrap">
            <RouterButtonLink
              to={routes.device}
              params={{ deviceUuid: row.original.uuid }}
              size="xs"
              variant="secondary"
            >
              {formatMessage({ id: "page.devices.list.open", defaultMessage: "Open" })}
            </RouterButtonLink>
            {canEditMesh({ owner_id: row.original.ownerId }, me) ? (
              <SettingsButton
                label={formatMessage({ id: "page.devices.detail.editSettings", defaultMessage: "Edit settings" })}
                onClick={() => setSettingsDevice(row.original)}
              />
            ) : null}
            {canArchiveDevice(row.original, me, row.original.ownerId) ? <ArchiveButton device={row.original} /> : null}
          </div>
        ),
      }),
    ],
    [formatMessage, formatLastSeen, formatWhen, toRelative, me, meId, ownerName, showOwner],
  );

  return (
    <>
      <ListFrame
        title={formatMessage({ id: "page.devices.list.title", defaultMessage: "Devices" })}
        description={
          devices.isPending
            ? formatMessage({ id: "page.devices.list.inventory.loading", defaultMessage: "Loading devices." })
            : devices.error
              ? formatMessage({
                  id: "page.devices.list.inventory.error",
                  defaultMessage: "Devices didn't load. Check your connection to the API and try again.",
                })
              : undefined
        }
        action={<RefreshedHint at={devices.dataUpdatedAt} />}
        toolbar={<SmartFilterToolbar filters={filters} labels={filterLabels} operatorLabels={filterOperatorLabels} />}
      >
        {devices.isPending ? <SkeletonRows /> : null}
        {devices.isPending || (devices.error && !devices.data) ? null : (
          <DataTable
            {...tableLabels}
            data={shownRows}
            columns={columns}
            getRowId={(row) => row.uuid}
            pageResetKey={filters.queryString}
            empty={
              filters.active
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
      {settingsDevice ? (
        <DeviceSettingsDialog device={settingsDevice} open onClose={() => setSettingsDevice(null)} />
      ) : null}
    </>
  );
}
