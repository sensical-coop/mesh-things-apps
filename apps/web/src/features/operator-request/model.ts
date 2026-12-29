import { OperatorRequestFilter, OperatorRequestStatus } from "@mtt/domain/operator-request/status";

/** Pending, approved, rejected, then everything: the order the filter shows them. */
export const OPERATOR_REQUEST_STATUSES = [
  OperatorRequestStatus.Pending,
  OperatorRequestStatus.Approved,
  OperatorRequestStatus.Rejected,
  OperatorRequestFilter.All,
] as const;

export type OperatorRequestStatusFilter = (typeof OPERATOR_REQUEST_STATUSES)[number];
