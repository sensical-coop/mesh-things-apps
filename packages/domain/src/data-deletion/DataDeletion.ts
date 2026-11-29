import { DataDeletionStatus } from "./status.ts";

/**
 * Still pending past its date: the lifecycle job has tried or hasn't run yet.
 * Worth a superuser's look.
 */
export function isOverdue(row: { status: DataDeletionStatus; deleteAfter: string }, now: number): boolean {
  return row.status === DataDeletionStatus.Pending && new Date(row.deleteAfter).getTime() <= now;
}
