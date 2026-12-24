import type { DataDeletion } from "@mtt/contracts";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { StateLabel } from "@/components/state-label";

export type DataDeletionStatusLabelProps = {
  status: DataDeletion["status"];
  overdue: boolean;
};

export function DataDeletionStatusLabel({ status, overdue }: DataDeletionStatusLabelProps): ReactElement {
  const { formatMessage } = useIntl();
  if (overdue) {
    return (
      <StateLabel tone="error">
        {formatMessage({ id: "feature.dataDeletion.status.overdue", defaultMessage: "Overdue" })}
      </StateLabel>
    );
  }
  const labels = {
    pending: formatMessage({ id: "feature.dataDeletion.status.pending", defaultMessage: "Scheduled" }),
    done: formatMessage({ id: "feature.dataDeletion.status.done", defaultMessage: "Deleted" }),
    cancelled: formatMessage({ id: "feature.dataDeletion.status.cancelled", defaultMessage: "Cancelled" }),
  };
  return <StateLabel>{labels[status]}</StateLabel>;
}
