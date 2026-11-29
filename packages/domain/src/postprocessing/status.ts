export const BackfillStatus = {
  Pending: "pending",
  Running: "running",
  Done: "done",
  Failed: "failed",
} as const;

export type BackfillStatus = (typeof BackfillStatus)[keyof typeof BackfillStatus];
