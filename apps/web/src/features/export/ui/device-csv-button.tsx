import type { DeviceRead } from "@mtt/contracts";
import { Button } from "@mtt/ui/vendor/boardui/base/buttons/button";
import { RiFileDownloadLine } from "@remixicon/react";
import { useState } from "react";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { DialogPresence } from "@/components/dialog-presence";
import { DeviceCsvDialog } from "@/features/export/ui/device-csv-dialog";

export type DeviceCsvButtonProps = {
  device: DeviceRead;
};

/** On a device's page only: in a table a button per row would crowd it. */
export function DeviceCsvButton({ device }: DeviceCsvButtonProps): ReactElement {
  const { formatMessage } = useIntl();
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button
        type="button"
        size="xs"
        variant="secondary"
        leadingIcon={RiFileDownloadLine}
        onClick={() => setOpen(true)}
      >
        {formatMessage({ id: "feature.export.device.button", defaultMessage: "Download CSV" })}
      </Button>
      <DialogPresence>
        {open ? <DeviceCsvDialog device={device} onClose={() => setOpen(false)} /> : null}
      </DialogPresence>
    </>
  );
}
