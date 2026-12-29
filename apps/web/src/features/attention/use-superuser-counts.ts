import { DataDeletionStatus } from "@mtt/domain/data-deletion/status";
import { OperatorRequestStatus } from "@mtt/domain/operator-request/status";
import { useMe } from "@/features/auth/use-me";
import { CONSOLE_PAGES } from "@/features/console/pages";
import { isDeletionOverdue } from "@/features/data-deletion/model";
import { useDataDeletionsQuery } from "@/features/data-deletion/queries";
import { useOperatorRequestsQuery } from "@/features/operator-request/queries";
import { usePlanRequestsQuery } from "@/features/plan/queries";

/**
 * What waits on a superuser, for the console nav: operator and plan requests to decide, and
 * scheduled deletions past their date. Zero for everyone else, who never fetch them.
 */
export function useSuperuserCounts(): {
  pendingRequests: number;
  pendingPlanRequests: number;
  overdueDeletions: number;
} {
  const { me } = useMe();
  const requests = useOperatorRequestsQuery(
    { status: OperatorRequestStatus.Pending },
    CONSOLE_PAGES.operatorRequests.allow(me),
  );
  const planRequests = usePlanRequestsQuery(
    { status: OperatorRequestStatus.Pending },
    CONSOLE_PAGES.planRequests.allow(me),
  );
  const deletions = useDataDeletionsQuery(
    { status: DataDeletionStatus.Pending },
    CONSOLE_PAGES.dataDeletions.allow(me),
  );
  const now = Date.now();
  return {
    pendingRequests: requests.data?.length ?? 0,
    pendingPlanRequests: planRequests.data?.length ?? 0,
    overdueDeletions: (deletions.data ?? []).filter((row) => isDeletionOverdue(row, now)).length,
  };
}
