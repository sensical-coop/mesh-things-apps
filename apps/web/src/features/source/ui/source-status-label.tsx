import { SourceStatus } from "@mtt/domain/source/status";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { StatusBadge } from "@/components/status-badge";

export type SourceStatusLabelProps = {
  /** The bridge's status as the API reports it: connected, disconnected, paused, or unknown. */
  status: string;
};

export function SourceStatusLabel({ status }: SourceStatusLabelProps): ReactElement {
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
  const shown = Object.hasOwn(known, status)
    ? known[status as SourceStatus]
    : {
        tone: undefined,
        label: formatMessage({ id: "feature.source.status.unknown", defaultMessage: "Unknown" }),
      };
  return <StatusBadge tone={shown.tone}>{shown.label}</StatusBadge>;
}
