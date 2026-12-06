import type { DeviceRead } from "@mtt/contracts";
import { cx } from "@mtt/ui/utils";
import { Button } from "@mtt/ui/vendor/boardui/base/buttons/button";
import { RiArchiveFill, RiArchiveLine } from "@remixicon/react";
import { useState } from "react";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { ArchiveSettingsDialog } from "@/features/archive/ui/archive-settings-dialog";
import { deviceTitle } from "@/features/device/model";

export type ArchiveButtonProps = {
  device: DeviceRead;
};

/** Opens the device's archive setting. Filled, in the accent, while the device is archived. */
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
      <Button
        type="button"
        size="xs"
        variant="secondary"
        iconOnly
        leadingIcon={archived ? RiArchiveFill : RiArchiveLine}
        className={cx(archived && "text-accent-600")}
        aria-label={label}
        title={label}
        onClick={() => setOpen(true)}
      />
      {open ? <ArchiveSettingsDialog device={device} open onClose={() => setOpen(false)} /> : null}
    </>
  );
}
