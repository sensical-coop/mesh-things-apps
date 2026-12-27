import type { Export } from "@mtt/contracts";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { StateLabel } from "@/components/state-label";
import { StatusBadge } from "@/components/status-badge";

export type ExportStatusLabelProps = {
  status: Export["status"];
};

export function ExportStatusLabel({ status }: ExportStatusLabelProps): ReactElement {
  const { formatMessage } = useIntl();
  const label = {
    queued: formatMessage({ id: "feature.export.status.queued", defaultMessage: "Queued" }),
    running: formatMessage({ id: "feature.export.status.running", defaultMessage: "Preparing" }),
    ready: formatMessage({ id: "feature.export.status.ready", defaultMessage: "Ready" }),
    failed: formatMessage({ id: "feature.export.status.failed", defaultMessage: "Failed" }),
    expired: formatMessage({ id: "feature.export.status.expired", defaultMessage: "Expired" }),
  }[status];
  if (status === "running") {
    return <StatusBadge tone="success">{label}</StatusBadge>;
  }
  const tone = status === "failed" ? "error" : status === "ready" ? "success" : undefined;
  return <StateLabel tone={tone}>{label}</StateLabel>;
}
