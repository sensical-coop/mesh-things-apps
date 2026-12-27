import { Button } from "@mtt/ui/vendor/boardui/base/buttons/button";
import { RiBellLine } from "@remixicon/react";
import { useState } from "react";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { DialogPresence } from "@/components/dialog-presence";
import { IconTooltip } from "@/components/icon-tooltip";
import { AlarmDetectorsDialog } from "@/features/alarm/ui/alarm-detectors-dialog";

export function AlarmBellButton({
  deviceUuid,
  channel,
  label,
}: {
  deviceUuid: string;
  channel: string;
  label: string;
}): ReactElement {
  const { formatMessage } = useIntl();
  const [open, setOpen] = useState(false);
  const name = formatMessage({ id: "feature.alarm.bellButton.label", defaultMessage: "Alarms for {label}" }, { label });
  return (
    <>
      <IconTooltip label={name}>
        <Button
          type="button"
          size="xs"
          variant="secondary"
          iconOnly
          leadingIcon={RiBellLine}
          aria-label={name}
          onClick={() => setOpen(true)}
        />
      </IconTooltip>
      <DialogPresence>
        {open ? (
          <AlarmDetectorsDialog
            onClose={() => setOpen(false)}
            deviceUuid={deviceUuid}
            channel={channel}
            label={label}
          />
        ) : null}
      </DialogPresence>
    </>
  );
}
