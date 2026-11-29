import {
  getOperatorRequestsListQueryOptions,
  getOperatorRequestsListQueryKey,
  getOperatorRequestsRetrieveQueryOptions,
  getOperatorRequestsRetrieveQueryKey,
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
  mineKey: getOwnersMeOperatorRequestRetrieveQueryKey,
  create: getOwnersMeOperatorRequestCreateMutationOptions,
  /** Superusers only. */
  list: getOperatorRequestsListQueryOptions,
  listKey: getOperatorRequestsListQueryKey,
  retrieve: getOperatorRequestsRetrieveQueryOptions,
  retrieveKey: getOperatorRequestsRetrieveQueryKey,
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
        const data = await ownersMeOperatorRequestRetrieve({ signal });
        return data;
      } catch (error) {
        if (readApiError(error).status === 404) return null;
        throw error;
      }
    },
  });
}
