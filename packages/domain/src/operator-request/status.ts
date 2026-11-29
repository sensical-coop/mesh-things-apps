export const OperatorRequestStatus = {
  Pending: "pending",
  Approved: "approved",
  Rejected: "rejected",
} as const;

export type OperatorRequestStatus = (typeof OperatorRequestStatus)[keyof typeof OperatorRequestStatus];

export const OperatorRequestDecision = {
  Approve: "approve",
  Reject: "reject",
} as const;

export type OperatorRequestDecision = (typeof OperatorRequestDecision)[keyof typeof OperatorRequestDecision];

/** What the list endpoint filters by: one status, or all of them. */
export const OperatorRequestFilter = { ...OperatorRequestStatus, All: "all" } as const;

export type OperatorRequestFilter = (typeof OperatorRequestFilter)[keyof typeof OperatorRequestFilter];
