import type { DeviceRead } from "@mtt/contracts";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { StateLabel } from "@/components/state-label";

export type DeviceProtocolBadgeProps = {
  device: Pick<DeviceRead, "protocol_mismatch">;
};

export function DeviceProtocolBadge({ device }: DeviceProtocolBadgeProps): ReactElement | null {
  const { formatMessage } = useIntl();
  if (!device.protocol_mismatch) {
    return null;
  }
  return (
    <StateLabel tone="error">
      {formatMessage({ id: "feature.device.protocolBadge.mismatch", defaultMessage: "Protocol mismatch" })}
    </StateLabel>
  );
}
