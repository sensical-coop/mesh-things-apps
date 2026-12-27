import { useIntl } from "react-intl";

export function useKindLabels(): { gateway: string; node: string } {
  const { formatMessage } = useIntl();
  return {
    gateway: formatMessage({ id: "feature.device.kindBadge.gateway", defaultMessage: "Gateway" }),
    node: formatMessage({ id: "feature.device.kindBadge.node", defaultMessage: "Node" }),
  };
}

export function useLiveLabels(): { live: string; silent: string } {
  const { formatMessage } = useIntl();
  return {
    live: formatMessage({ id: "feature.device.silentBadge.live", defaultMessage: "Live" }),
    silent: formatMessage({ id: "feature.device.silentBadge.silent", defaultMessage: "Silent" }),
  };
}
