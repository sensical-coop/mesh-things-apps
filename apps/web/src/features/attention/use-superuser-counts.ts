import { DataDeletionStatus } from "@mtt/domain/data-deletion/status";
import { OperatorRequestStatus } from "@mtt/domain/operator-request/status";
import { useQuery } from "@tanstack/react-query";
import { useMe } from "@/features/auth/use-me";
import { isDeletionOverdue } from "@/features/data-deletion/model";
import { useDataDeletionsQuery } from "@/features/data-deletion/queries";
import { operatorRequestRepository } from "@/features/operator-request/repository";

/**
 * What waits on a superuser, for the console nav: operator requests to decide, and
 * scheduled deletions past their date. Zero for everyone else, who never fetch them.
 */
export function useSuperuserCounts(): { pendingRequests: number; overdueDeletions: number } {
  const { isSuperuser } = useMe();
  const requests = useQuery({
    ...operatorRequestRepository.list({ status: OperatorRequestStatus.Pending }),
    enabled: isSuperuser,
  });
  const deletions = useDataDeletionsQuery({ status: DataDeletionStatus.Pending }, isSuperuser);
  const now = Date.now();
  return {
    pendingRequests: requests.data?.length ?? 0,
    overdueDeletions: (deletions.data ?? []).filter((row) => isDeletionOverdue(row, now)).length,
  };
}
