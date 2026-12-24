import type { ReactElement } from "react";
import { useIntl } from "react-intl";

export type DeviceKindLabelProps = {
  isGateway: boolean;
};

export function DeviceKindLabel({ isGateway }: DeviceKindLabelProps): ReactElement {
  const { formatMessage } = useIntl();
  return (
    <span className="text-body-2-regular text-text-secondary">
      {isGateway
        ? formatMessage({ id: "feature.device.kindBadge.gateway", defaultMessage: "Gateway" })
        : formatMessage({ id: "feature.device.kindBadge.node", defaultMessage: "Node" })}
    </span>
  );
}
