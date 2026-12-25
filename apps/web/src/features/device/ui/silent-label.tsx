import type { DeviceRead } from "@mtt/contracts";
import { isSilent } from "@mtt/domain/shared/silence";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { StateLabel } from "@/components/state-label";
import { deviceLastSeen } from "../model";

export type DeviceSilentLabelProps = {
  device: Pick<DeviceRead, "last_seen" | "discovered_at" | "publish_interval_seconds">;
};

export function DeviceSilentLabel({ device }: DeviceSilentLabelProps): ReactElement {
  const { formatMessage } = useIntl();
  return isSilent(deviceLastSeen(device), device.publish_interval_seconds) ? (
    <StateLabel tone="error">
      {formatMessage({ id: "feature.device.silentBadge.silent", defaultMessage: "Silent" })}
    </StateLabel>
  ) : (
    <StateLabel tone="success">
      {formatMessage({ id: "feature.device.silentBadge.live", defaultMessage: "Live" })}
    </StateLabel>
  );
}
