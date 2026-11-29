export const DataDeletionStatus = {
  Pending: "pending",
  Cancelled: "cancelled",
  Done: "done",
} as const;

export type DataDeletionStatus = (typeof DataDeletionStatus)[keyof typeof DataDeletionStatus];

/** What the list endpoint filters by: one status, or all of them. */
export const DataDeletionFilter = { ...DataDeletionStatus, All: "all" } as const;

export type DataDeletionFilter = (typeof DataDeletionFilter)[keyof typeof DataDeletionFilter];
