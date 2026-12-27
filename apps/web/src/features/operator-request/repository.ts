import {
  getOperatorRequestsListQueryOptions,
  getOperatorRequestsRetrieveQueryOptions,
  getOperatorRequestsUpdateMutationOptions,
  getOwnersMeOperatorRequestCreateMutationOptions,
  getOwnersMeOperatorRequestRetrieveQueryKey,
  ownersMeOperatorRequestRetrieve,
} from "@mtt/contracts/api";
import { queryOptions } from "@tanstack/react-query";
import { readApiError } from "@/lib/api-errors";

export const operatorRequestRepository = {
  /** The caller's latest request, or `null` when they never asked. */
  mine: myOperatorRequestQuery,
  create: getOwnersMeOperatorRequestCreateMutationOptions,
  /** Superusers only. */
  list: getOperatorRequestsListQueryOptions,
  retrieve: getOperatorRequestsRetrieveQueryOptions,
  decide: getOperatorRequestsUpdateMutationOptions,
};

/**
 * The API answers 404 when the caller never asked. That's an answer rather than a
 * failure, so it's cached as `null` instead of being refetched on every visit.
 */
function myOperatorRequestQuery() {
  return queryOptions({
    queryKey: getOwnersMeOperatorRequestRetrieveQueryKey(),
    queryFn: async ({ signal }) => {
      try {
        return await ownersMeOperatorRequestRetrieve({ signal });
      } catch (error) {
        if (readApiError(error).status === 404) {
          return null;
        }
        throw error;
      }
    },
  });
}
