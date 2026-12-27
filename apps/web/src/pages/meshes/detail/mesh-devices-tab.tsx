import type { DeviceRead } from "@mtt/contracts";
import { RiPulseLine } from "@remixicon/react";
import { legacyCreateColumnHelper } from "@tanstack/react-table/legacy";
import { useCallback, useMemo, useState } from "react";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { DataTable } from "@/components/data-table";
import { DialogPresence } from "@/components/dialog-presence";
import { ListFrame } from "@/components/list-frame";
import { LoadError } from "@/components/load-error";
import { SmartFilterToolbar } from "@/components/smart-filter-toolbar";
import { StatsSection } from "@/components/stats-section";
import { LiveLabel } from "@/features/device/ui/live-label";
import { DeviceRadioFilter } from "@/features/device/ui/radio-filter";
import { DeviceSettingsDialog } from "@/features/device/ui/settings-dialog";
import { useBulkAllow } from "@/features/device/use-bulk-allow";
import { useDeviceColumns } from "@/features/device/use-device-columns";
import { MESH_DEVICES_ANCHOR } from "@/features/mesh/devices-link";
import type { MeshAttention } from "@/features/mesh/model";
import type { useMeshDevicesQuery } from "@/features/mesh/queries";
import { MeshDeviceKpis } from "@/features/mesh/ui/mesh-device-kpis";
import { MeshNoDevices } from "./mesh-no-devices";
import type { MeshDeviceRow, useMeshDeviceView } from "./use-mesh-device-view";

const col = legacyCreateColumnHelper<MeshDeviceRow>();

export function MeshDevicesTab({
  devices,
  hasDevices,
  view,
  attention,
  now,
  canEdit,
  ownerId,
}: {
  devices: ReturnType<typeof useMeshDevicesQuery>;
  hasDevices: boolean;
  view: ReturnType<typeof useMeshDeviceView>;
  attention: MeshAttention | undefined;
  now: number;
  canEdit: boolean;
  /** Who owns the mesh; unknown while it loads. */
  ownerId: string | undefined;
}): ReactElement {
  const { formatMessage } = useIntl();
  const { filters, radio, setRadio, ranked, byRadio } = view;
  const [settingsDevice, setSettingsDevice] = useState<DeviceRead | null>(null);
  const bulkAllow = useBulkAllow(() => canEdit);
  const ownerOf = useCallback(() => ownerId, [ownerId]);
  const shared = useDeviceColumns<MeshDeviceRow>({ sortable: true, ownerOf, onSettings: setSettingsDevice });
  const showAccess = ranked.some((row) => !row.is_allowed);
  const columns = useMemo(
    () => [
      shared.device,
      shared.role,
      shared.firmware,
      col.accessor("live", {
        header: formatMessage({ id: "page.devices.list.columns.status", defaultMessage: "Status" }),
        size: 120,
        meta: { icon: RiPulseLine },
        cell: (info) => <LiveLabel live={info.getValue()} />,
      }),
      shared.lastSeen,
      ...(showAccess ? [shared.access] : []),
      shared.actions("actions"),
    ],
    [formatMessage, shared, showAccess],
  );
  return (
    <>
      {hasDevices ? <MeshDeviceKpis devices={devices.data} attention={attention} now={now} /> : null}
      <StatsSection
        id={MESH_DEVICES_ANCHOR}
        title={formatMessage({ id: "page.meshes.detail.devices.title", defaultMessage: "Devices" })}
      >
        <ListFrame
          toolbar={
            hasDevices ? (
              <>
                <SmartFilterToolbar filters={filters} />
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
            ) : undefined
          }
        >
          <LoadError query={devices} className="px-5 py-4">
            {formatMessage({ id: "page.devices.list.inventory.error", defaultMessage: "Devices didn't load." })}
          </LoadError>
          {hasDevices ? (
            <DataTable
              id="mesh-devices"
              data={devices.data && byRadio[radio]}
              columns={columns}
              getRowId={(row) => row.uuid}
              pageResetKey={`${radio}?${filters.appliedKey}`}
              selection={bulkAllow.selection}
              empty={formatMessage({
                id: "page.meshes.detail.devices.noMatch",
                defaultMessage: "No devices on this mesh match these filters.",
              })}
            />
          ) : null}
          {devices.data && devices.data.length === 0 ? (
            <div className="p-4">
              <MeshNoDevices canEdit={canEdit} />
            </div>
          ) : null}
        </ListFrame>
      </StatsSection>
      {bulkAllow.dialog}
      <DialogPresence>
        {settingsDevice ? (
          <DeviceSettingsDialog device={settingsDevice} onClose={() => setSettingsDevice(null)} />
        ) : null}
      </DialogPresence>
    </>
  );
}
