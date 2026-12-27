import type { DeviceRead } from "@mtt/contracts";
import { DropdownMenuItem } from "@mtt/ui/vendor/shadcn/dropdown-menu";
import { RiBellLine } from "@remixicon/react";
import { useState } from "react";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { DialogPresence } from "@/components/dialog-presence";
import { RowMenu } from "@/components/row-menu";
import { AlarmDetectorsDialog } from "@/features/alarm/ui/alarm-detectors-dialog";
import { deviceArchiveState } from "@/features/archive/model";
import { ArchiveMenuItem } from "@/features/archive/ui/archive-menu-item";
import { ArchiveSettingsDialog } from "@/features/archive/ui/archive-settings-dialog";

export type ChannelActionsMenuProps = {
  device: DeviceRead;
  channel: string;
  label: string;
};

/**
 * A card's settings: the channel's alarms, and the archive of the whole device. For
 * those who may archive; everyone else gets the alarm bell alone.
 */
export function ChannelActionsMenu({ device, channel, label }: ChannelActionsMenuProps): ReactElement {
  const { formatMessage } = useIntl();
  const [dialog, setDialog] = useState<"alarms" | "archive" | null>(null);
  return (
    <>
      <RowMenu name={label}>
        <DropdownMenuItem onClick={() => setDialog("alarms")}>
          <RiBellLine aria-hidden />
          {formatMessage({ id: "feature.device.channelActions.alarms", defaultMessage: "Alarms" })}
        </DropdownMenuItem>
        <ArchiveMenuItem state={deviceArchiveState(device)} onClick={() => setDialog("archive")} />
      </RowMenu>
      <DialogPresence>
        {dialog === "alarms" ? (
          <AlarmDetectorsDialog
            onClose={() => setDialog(null)}
            deviceUuid={device.uuid}
            channel={channel}
            label={label}
          />
        ) : null}
      </DialogPresence>
      <DialogPresence>
        {dialog === "archive" ? <ArchiveSettingsDialog device={device} onClose={() => setDialog(null)} /> : null}
      </DialogPresence>
    </>
  );
}
