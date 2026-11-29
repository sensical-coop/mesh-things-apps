import { useQuery } from "@tanstack/react-query";
import { useMe } from "@/features/auth/use-me";
import { isOverdue } from "@mtt/domain/data-deletion/DataDeletion";
import { DataDeletionStatus } from "@mtt/domain/data-deletion/status";
import { OperatorRequestStatus } from "@mtt/domain/operator-request/status";
import { dataDeletionRepository } from "@/features/data-deletion/repository";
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
  const deletions = useQuery({
    ...dataDeletionRepository.list({ status: DataDeletionStatus.Pending }),
    enabled: isSuperuser,
  });
  const now = new Date();
  return {
    pendingRequests: requests.data?.length ?? 0,
    overdueDeletions: (deletions.data ?? []).filter((row) =>
      isOverdue({ status: row.status, deleteAfter: row.delete_after }, now.getTime()),
    ).length,
  };
}
