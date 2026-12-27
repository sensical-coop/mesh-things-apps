import type { DeviceRead } from "@mtt/contracts";
import { Switch } from "@mtt/ui/vendor/shadcn/switch";
import { useMutation } from "@tanstack/react-query";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { deviceRepository } from "@/features/device/repository";

export type DeviceAbsenceToggleProps = {
  device: DeviceRead;
};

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
