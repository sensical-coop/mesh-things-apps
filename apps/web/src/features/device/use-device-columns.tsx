import type { DeviceRead } from "@mtt/contracts";
import { RiCodeSSlashLine, RiCpuLine, RiLock2Line, RiRouterLine, RiTimeLine } from "@remixicon/react";
import { legacyCreateColumnHelper } from "@tanstack/react-table/legacy";
import { useMemo } from "react";
import { useIntl } from "react-intl";
import { RelativeTime } from "@/components/relative-time";
import { RowLink } from "@/components/row-link";
import { canArchiveDevice } from "@/features/archive/model";
import { useMe } from "@/features/auth/use-me";
import { canEditMesh } from "@/features/mesh/model";
import { routes } from "@/router";
import { deviceLastSeen, deviceTitle } from "./model";
import { DeviceAllowedLabel } from "./ui/allowed-label";
import { DeviceRowActions } from "./ui/device-row-actions";
import { DeviceFirmwareCell } from "./ui/firmware-cell";
import { DeviceKindLabel } from "./ui/kind-label";

/**
 * The columns both device tables share, ids included. Each table puts them in order around its own:
 * a status column (one judges liveness per row, the other once for the list), and who owns what.
 * `sortable` is off where the server pages the rows. `ownerOf` is stable; it says whose mesh a row is in.
 */
export function useDeviceColumns<T extends DeviceRead>({
  sortable,
  ownerOf,
  onSettings,
}: {
  sortable: boolean;
  ownerOf: (row: T) => string | undefined;
  onSettings: (row: T) => void;
}) {
  const { formatMessage } = useIntl();
  const { me } = useMe();
  return useMemo(() => {
    const col = legacyCreateColumnHelper<T>();
    return {
      device: col.accessor((row) => deviceTitle(row), {
        id: "device",
        header: formatMessage({ id: "page.devices.list.columns.device", defaultMessage: "Device" }),
        size: 220,
        meta: { icon: RiRouterLine },
        cell: (info) => (
          <RowLink to={routes.device} params={{ deviceUuid: info.row.original.uuid }}>
            {info.getValue()}
          </RowLink>
        ),
      }),
      role: col.accessor((row) => row.is_gateway, {
        id: "is_gateway",
        enableSorting: sortable,
        header: formatMessage({ id: "page.devices.list.columns.role", defaultMessage: "Role" }),
        size: 130,
        meta: { icon: RiCpuLine, card: false },
        cell: (info) => <DeviceKindLabel isGateway={info.getValue()} />,
      }),
      firmware: col.accessor((row) => row.firmware_version, {
        id: "firmware_version",
        enableSorting: sortable,
        header: formatMessage({ id: "page.devices.list.columns.firmware", defaultMessage: "Firmware" }),
        size: 130,
        meta: { icon: RiCodeSSlashLine, card: false },
        cell: (info) => <DeviceFirmwareCell device={info.row.original} />,
      }),
      lastSeen: col.accessor((row) => deviceLastSeen(row), {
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
      access: col.accessor((row) => row.is_allowed, {
        id: "is_allowed",
        enableSorting: sortable,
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
      /** `id` stays what each table has always called it: its column state is stored under it. */
      actions: (id: string) =>
        col.display({
          id,
          enableSorting: false,
          size: 80,
          meta: { align: "end", pinned: true },
          header: () => (
            <span className="sr-only">
              {formatMessage({ id: "page.devices.list.columns.actions", defaultMessage: "Actions" })}
            </span>
          ),
          cell: ({ row }) => {
            const ownerId = ownerOf(row.original);
            return (
              <DeviceRowActions
                device={row.original}
                canEdit={ownerId !== undefined && canEditMesh({ owner_id: ownerId }, me)}
                canArchive={canArchiveDevice(row.original, me, ownerId)}
                onSettings={() => onSettings(row.original)}
              />
            );
          },
        }),
    };
  }, [formatMessage, me, sortable, ownerOf, onSettings]);
}
