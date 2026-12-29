import type { DataDeletion } from "@mtt/contracts";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { StateLabel } from "@/components/state-label";
import { useDataDeletionStatusLabels } from "../use-status-labels";

export type DataDeletionStatusLabelProps = {
  status: DataDeletion["status"];
  overdue: boolean;
};

export function DataDeletionStatusLabel({ status, overdue }: DataDeletionStatusLabelProps): ReactElement {
  const { formatMessage } = useIntl();
  const labels = useDataDeletionStatusLabels();
  if (overdue) {
    return (
      <StateLabel tone="error">
        {formatMessage({ id: "feature.dataDeletion.status.overdue", defaultMessage: "Overdue" })}
      </StateLabel>
    );
  }
  return <StateLabel>{labels[status]}</StateLabel>;
}
