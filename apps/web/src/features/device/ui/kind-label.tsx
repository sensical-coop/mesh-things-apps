import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { StateLabel } from "@/components/state-label";

export type DeviceKindLabelProps = {
  isGateway: boolean;
};

export function DeviceKindLabel({ isGateway }: DeviceKindLabelProps): ReactElement {
  const { formatMessage } = useIntl();
  return (
    <StateLabel tone={isGateway ? "info" : undefined}>
      {isGateway
        ? formatMessage({ id: "feature.device.kindBadge.gateway", defaultMessage: "Gateway" })
        : formatMessage({ id: "feature.device.kindBadge.node", defaultMessage: "Node" })}
    </StateLabel>
  );
}
