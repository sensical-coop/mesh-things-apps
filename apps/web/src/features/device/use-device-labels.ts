import { useIntl } from "react-intl";
import type { DeviceState } from "./model";

export function useKindLabels(): { gateway: string; node: string } {
  const { formatMessage } = useIntl();
  return {
    gateway: formatMessage({ id: "feature.device.kindBadge.gateway", defaultMessage: "Gateway" }),
    node: formatMessage({ id: "feature.device.kindBadge.node", defaultMessage: "Node" }),
  };
}

export function useStateLabels(): Record<DeviceState, string> {
  const { formatMessage } = useIntl();
  return {
    live: formatMessage({ id: "feature.device.silentBadge.live", defaultMessage: "Live" }),
    silent: formatMessage({ id: "feature.device.silentBadge.silent", defaultMessage: "Silent" }),
    blocked: formatMessage({ id: "feature.device.allowedBadge.no", defaultMessage: "Blocked" }),
  };
}
