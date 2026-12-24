import { RiForbidLine } from "@remixicon/react";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";

export type DeviceAllowedLabelProps = {
  allowed: boolean;
};

/** "Blocked" on a device whose packets are dropped. Allowed is the norm, so it isn't said. */
export function DeviceAllowedLabel({ allowed }: DeviceAllowedLabelProps): ReactElement | null {
  const { formatMessage } = useIntl();
  if (allowed) {
    return null;
  }
  return (
    <span className="inline-flex shrink-0 items-center gap-1 text-body-2-regular text-text-secondary">
      <RiForbidLine className="size-4 shrink-0" aria-hidden />
      {formatMessage({ id: "feature.device.allowedBadge.no", defaultMessage: "Blocked" })}
    </span>
  );
}
