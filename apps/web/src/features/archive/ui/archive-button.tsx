import type { DeviceRead } from "@mtt/contracts";
import { Button } from "@mtt/ui/vendor/boardui/base/buttons/button";
import { RiArchiveFill, RiArchiveLine } from "@remixicon/react";
import { useState } from "react";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { DialogPresence } from "@/components/dialog-presence";
import { IconTooltip } from "@/components/icon-tooltip";
import { ArchiveSettingsDialog } from "@/features/archive/ui/archive-settings-dialog";
import { deviceTitle } from "@/features/device/model";

export type ArchiveButtonProps = {
  device: DeviceRead;
};

export function ArchiveButton({ device }: ArchiveButtonProps): ReactElement {
  const { formatMessage } = useIntl();
  const [open, setOpen] = useState(false);
  const archived = device.archive_enabled === true;
  const label = archived
    ? formatMessage(
        { id: "feature.archive.button.labelOn", defaultMessage: "S3 storage for {device}: on" },
        { device: deviceTitle(device) },
      )
    : formatMessage(
        { id: "feature.archive.button.labelOff", defaultMessage: "S3 storage for {device}: off" },
        { device: deviceTitle(device) },
      );
  return (
    <>
      <IconTooltip label={label}>
        <Button
          type="button"
          size="xs"
          variant="secondary"
          iconOnly
          leadingIcon={archived ? RiArchiveFill : RiArchiveLine}
          aria-label={label}
          onClick={() => setOpen(true)}
        />
      </IconTooltip>
      <DialogPresence>
        {open ? <ArchiveSettingsDialog device={device} onClose={() => setOpen(false)} /> : null}
      </DialogPresence>
    </>
  );
}
