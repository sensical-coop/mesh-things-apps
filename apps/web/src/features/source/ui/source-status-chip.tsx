import { SourceStatus } from "@mtt/domain/source/status";
import { Chip } from "@mtt/ui/vendor/boardui/base/badges/chip";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";

export type SourceStatusChipProps = {
  /** The bridge's status as the API reports it: connected, disconnected, paused, or unknown. */
  status: string;
};

export function SourceStatusChip({ status }: SourceStatusChipProps): ReactElement {
  const { formatMessage } = useIntl();
  const known = {
    [SourceStatus.Connected]: {
      color: "lime",
      label: formatMessage({ id: "feature.source.status.connected", defaultMessage: "Connected" }),
    },
    [SourceStatus.Disconnected]: {
      color: "rose",
      label: formatMessage({ id: "feature.source.status.disconnected", defaultMessage: "Disconnected" }),
    },
    [SourceStatus.Paused]: {
      color: "yellow",
      label: formatMessage({ id: "feature.source.status.paused", defaultMessage: "Paused" }),
    },
  } as const;
  const shown = Object.hasOwn(known, status)
    ? known[status as SourceStatus]
    : {
        color: "neutral" as const,
        label: formatMessage({ id: "feature.source.status.unknown", defaultMessage: "Unknown" }),
      };
  return (
    <Chip variant="caption" color={shown.color} className="rounded-full">
      {shown.label}
    </Chip>
  );
}
