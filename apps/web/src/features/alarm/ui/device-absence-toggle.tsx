import type { DeviceRead } from "@mtt/contracts";
import { Switch } from "@mtt/ui/vendor/shadcn/switch";
import { useMutation } from "@tanstack/react-query";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { deviceRepository } from "@/features/device/repository";

export type DeviceAbsenceToggleProps = {
  device: DeviceRead;
};

// Directly toggles Device.absence_detection_enabled — fires only when this
// device stops publishing entirely. Per-channel detectors are unaffected
// and keep running either way, so this is a plain toggle, not a
// confirm-guarded bulk action.
export function DeviceAbsenceToggle({ device }: DeviceAbsenceToggleProps): ReactElement {
  const { formatMessage } = useIntl();
  const update = useMutation(deviceRepository.update());

  return (
    <label className="flex h-8 cursor-pointer items-center gap-2 text-body-2-regular text-text-secondary">
      {formatMessage({ id: "page.alarms.list.absence", defaultMessage: "Absence detection" })}
      <Switch
        checked={device.absence_detection_enabled}
        disabled={update.isPending}
        onCheckedChange={(enabled) =>
          update.mutate({ deviceUuid: device.uuid, data: { absence_detection_enabled: enabled } })
        }
      />
    </label>
  );
}
