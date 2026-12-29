import type { DeviceRead } from "@mtt/contracts";
import { Button } from "@mtt/ui/vendor/boardui/base/buttons/button";
import { RiBellLine } from "@remixicon/react";
import { useState } from "react";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { DialogPresence } from "@/components/dialog-presence";
import { IconTooltip } from "@/components/icon-tooltip";
import { AlarmRuleDialog } from "@/features/alarm/ui/alarm-rule-dialog";

export function AlarmBellButton({
  device,
  channel,
  label,
}: {
  device: DeviceRead;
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
        {open ? <AlarmRuleDialog devices={[device]} channel={channel} onClose={() => setOpen(false)} /> : null}
      </DialogPresence>
    </>
  );
}
