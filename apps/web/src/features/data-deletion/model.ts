import { canSeeDataDeletions as canSee } from "@mtt/domain/authz/authz";
import { DataDeletionFilter, DataDeletionStatus } from "@mtt/domain/data-deletion/status";
import { principalOf } from "../auth/principal.ts";

/** Pending, done, cancelled, then everything: the order the filter shows them. */
export const DATA_DELETION_STATUSES = [
  DataDeletionStatus.Pending,
  DataDeletionStatus.Done,
  DataDeletionStatus.Cancelled,
  DataDeletionFilter.All,
] as const;

export type DataDeletionStatusFilter = (typeof DATA_DELETION_STATUSES)[number];

export function canSeeDataDeletions(me: Parameters<typeof principalOf>[0] | undefined): boolean {
  return me ? canSee(principalOf(me)) : false;
}
