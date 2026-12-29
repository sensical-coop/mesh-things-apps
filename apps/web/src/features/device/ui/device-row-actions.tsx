import type { DeviceRead } from "@mtt/contracts";
import { DropdownMenuItem } from "@mtt/ui/vendor/shadcn/dropdown-menu";
import { RiSettings3Line } from "@remixicon/react";
import { useState } from "react";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { DialogPresence } from "@/components/dialog-presence";
import { RowMenu } from "@/components/row-menu";
import { SettingsButton } from "@/components/settings-button";
import { deviceArchiveState } from "@/features/archive/model";
import { ArchiveMenuItem } from "@/features/archive/ui/archive-menu-item";
import { ArchiveSettingsDialog } from "@/features/archive/ui/archive-settings-dialog";
import { deviceTitle } from "../model";

export type DeviceRowActionsProps = {
  device: DeviceRead;
  canEdit: boolean;
  canArchive: boolean;
  onSettings: () => void;
};

/** A device's actions in a table row. Its settings alone need no menu. */
export function DeviceRowActions({
  device,
  canEdit,
  canArchive,
  onSettings,
}: DeviceRowActionsProps): ReactElement | null {
  const { formatMessage } = useIntl();
  const [archiveOpen, setArchiveOpen] = useState(false);
  const settings = formatMessage({ id: "page.devices.detail.editSettings", defaultMessage: "Edit settings" });
  if (!canArchive) {
    return canEdit ? <SettingsButton label={settings} onClick={onSettings} /> : null;
  }
  return (
    <>
      <RowMenu name={deviceTitle(device)}>
        {canEdit ? (
          <DropdownMenuItem onClick={onSettings}>
            <RiSettings3Line aria-hidden />
            {settings}
          </DropdownMenuItem>
        ) : null}
        <ArchiveMenuItem state={deviceArchiveState(device)} onClick={() => setArchiveOpen(true)} />
      </RowMenu>
      <DialogPresence>
        {archiveOpen ? <ArchiveSettingsDialog device={device} onClose={() => setArchiveOpen(false)} /> : null}
      </DialogPresence>
    </>
  );
}
