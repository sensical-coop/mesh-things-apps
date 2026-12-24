import { Chip } from "@mtt/ui/vendor/boardui/base/badges/chip";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";

export type DeviceKindBadgeProps = {
  isGateway: boolean;
};

/** Neutral: colour on a device says how it is doing, not what it is. */
export function DeviceKindBadge({ isGateway }: DeviceKindBadgeProps): ReactElement {
  const { formatMessage } = useIntl();
  return (
    <Chip variant="caption" color="neutral" className="rounded-full">
      {isGateway
        ? formatMessage({ id: "feature.device.kindBadge.gateway", defaultMessage: "Gateway" })
        : formatMessage({ id: "feature.device.kindBadge.node", defaultMessage: "Node" })}
    </Chip>
  );
}
