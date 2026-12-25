import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { StateLabel } from "@/components/state-label";

export type DeviceAllowedLabelProps = {
  allowed: boolean;
};

/** "Blocked" on a device whose packets are dropped. Allowed is the norm, so it isn't said. */
export function DeviceAllowedLabel({ allowed }: DeviceAllowedLabelProps): ReactElement | null {
  const { formatMessage } = useIntl();
  if (allowed) {
    return null;
  }
  return <StateLabel>{formatMessage({ id: "feature.device.allowedBadge.no", defaultMessage: "Blocked" })}</StateLabel>;
}
