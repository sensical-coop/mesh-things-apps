import { SourceStatus } from "@mtt/domain/source/status";
import { useIntl } from "react-intl";

/** The bridge's status as the API reports it (connected, disconnected, paused, or unknown), in words and tone. */
export function useSourceStatus(status: string) {
  const { formatMessage } = useIntl();
  const known = {
    [SourceStatus.Connected]: {
      tone: "success",
      label: formatMessage({ id: "feature.source.status.connected", defaultMessage: "Connected" }),
    },
    [SourceStatus.Disconnected]: {
      tone: "error",
      label: formatMessage({ id: "feature.source.status.disconnected", defaultMessage: "Disconnected" }),
    },
    [SourceStatus.Paused]: {
      tone: "warning",
      label: formatMessage({ id: "feature.source.status.paused", defaultMessage: "Paused" }),
    },
  } as const;
  return Object.hasOwn(known, status)
    ? known[status as SourceStatus]
    : {
        tone: undefined,
        label: formatMessage({ id: "feature.source.status.unknown", defaultMessage: "Unknown" }),
      };
}
