import type { DataDeletionStatus } from "@mtt/domain/data-deletion/status";
import { useMemo } from "react";
import { useIntl } from "react-intl";

export function useDataDeletionStatusLabels(): Record<DataDeletionStatus, string> {
  const { formatMessage } = useIntl();
  return useMemo(
    () => ({
      pending: formatMessage({ id: "feature.dataDeletion.status.pending", defaultMessage: "Scheduled" }),
      done: formatMessage({ id: "feature.dataDeletion.status.done", defaultMessage: "Deleted" }),
      cancelled: formatMessage({ id: "feature.dataDeletion.status.cancelled", defaultMessage: "Cancelled" }),
    }),
    [formatMessage],
  );
}
