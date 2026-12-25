import type { OperatorRequest } from "@mtt/contracts";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { StateLabel } from "@/components/state-label";

export type OperatorRequestStatusLabelProps = {
  status: OperatorRequest["status"];
};

export function OperatorRequestStatusLabel({ status }: OperatorRequestStatusLabelProps): ReactElement {
  const { formatMessage } = useIntl();
  const labels = {
    pending: formatMessage({ id: "feature.operatorRequest.status.pending", defaultMessage: "Pending" }),
    approved: formatMessage({ id: "feature.operatorRequest.status.approved", defaultMessage: "Approved" }),
    rejected: formatMessage({ id: "feature.operatorRequest.status.rejected", defaultMessage: "Rejected" }),
  };
  const tone = { pending: "warning", approved: "success", rejected: undefined } as const;
  return <StateLabel tone={tone[status]}>{labels[status]}</StateLabel>;
}
