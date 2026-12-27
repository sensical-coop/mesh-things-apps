import type { DeviceRead } from "@mtt/contracts";
import type { DataTableSelection } from "@mtt/ui/components/data-table";
import { Button } from "@mtt/ui/vendor/boardui/base/buttons/button";
import { RiForbidLine, RiShieldCheckLine } from "@remixicon/react";
import { useState } from "react";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { DialogPresence } from "@/components/dialog-presence";
import { useMe } from "@/features/auth/use-me";
import { deviceTitle } from "@/features/device/model";
import { BulkAllowDialog } from "@/features/device/ui/bulk-allow-dialog";
import { canEditMesh } from "@/features/mesh/model";

type Run = { allow: boolean; devices: Array<DeviceRead>; setSelected: (ids: Array<string>) => void };

/** Allowing and blocking several devices of a table: its `selection`, and the dialog to render beside it. */
export function useBulkAllow<T extends DeviceRead>(
  /** Whose mesh a row is in, as for `useDeviceColumns`; only the mesh's owner can block its devices. */
  ownerOf: (row: T) => string | undefined,
): { selection: DataTableSelection<T>; dialog: ReactElement } {
  const { formatMessage } = useIntl();
  const { me } = useMe();
  const [run, setRun] = useState<Run | null>(null);

  return {
    selection: {
      canSelect: (device) => {
        const ownerId = ownerOf(device);
        return ownerId !== undefined && canEditMesh({ owner_id: ownerId }, me);
      },
      rowLabel: (device) =>
        formatMessage(
          { id: "common.dataTable.selectRow", defaultMessage: "Select {name}" },
          { name: deviceTitle(device) },
        ),
      actions: (devices, setSelected) => {
        const blocked = devices.filter((device) => !device.is_allowed);
        const allowed = devices.filter((device) => device.is_allowed);
        return (
          <>
            <Button
              type="button"
              size="xs"
              variant="secondary"
              leadingIcon={RiShieldCheckLine}
              disabled={blocked.length === 0}
              onClick={() => setRun({ allow: true, devices: blocked, setSelected })}
            >
              {formatMessage({ id: "feature.device.bulkAllow.allow", defaultMessage: "Allow" })}
            </Button>
            <Button
              type="button"
              size="xs"
              variant="secondary"
              leadingIcon={RiForbidLine}
              disabled={allowed.length === 0}
              onClick={() => setRun({ allow: false, devices: allowed, setSelected })}
            >
              {formatMessage({ id: "feature.device.bulkAllow.block", defaultMessage: "Block" })}
            </Button>
          </>
        );
      },
    },
    // Not among the bar's buttons: a refresh that empties the bar would unmount it halfway.
    dialog: (
      <DialogPresence>
        {run ? (
          <BulkAllowDialog
            allow={run.allow}
            devices={run.devices}
            onFinished={(failed) => run.setSelected(failed.map((device) => device.uuid))}
            onClose={() => setRun(null)}
          />
        ) : null}
      </DialogPresence>
    ),
  };
}
