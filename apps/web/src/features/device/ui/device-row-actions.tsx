import type { DeviceRead } from "@mtt/contracts";
import { DropdownMenuItem } from "@mtt/ui/vendor/shadcn/dropdown-menu";
import { RiSettings3Line } from "@remixicon/react";
import { useState } from "react";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { RowMenu } from "@/components/row-menu";
import { SettingsButton } from "@/components/settings-button";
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
        <ArchiveMenuItem
          state={{ devices: 1, archived: device.archive_enabled ? 1 : 0 }}
          onClick={() => setArchiveOpen(true)}
        />
      </RowMenu>
      {archiveOpen ? <ArchiveSettingsDialog device={device} open onClose={() => setArchiveOpen(false)} /> : null}
    </>
  );
}
