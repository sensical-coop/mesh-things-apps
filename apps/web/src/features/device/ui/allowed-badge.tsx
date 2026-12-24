import { Chip } from "@mtt/ui/vendor/boardui/base/badges/chip";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";

export type DeviceAllowedBadgeProps = {
  allowed: boolean;
};

/** "Blocked" on a device whose packets are dropped. Allowed is the norm, so it isn't said. */
export function DeviceAllowedBadge({ allowed }: DeviceAllowedBadgeProps): ReactElement | null {
  const { formatMessage } = useIntl();
  if (allowed) {
    return null;
  }
  return (
    <Chip variant="caption" color="rose" className="shrink-0 rounded-full">
      {formatMessage({ id: "feature.device.allowedBadge.no", defaultMessage: "Blocked" })}
    </Chip>
  );
}
