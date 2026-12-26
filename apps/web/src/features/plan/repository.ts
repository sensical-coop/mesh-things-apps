import {
  getOwnersMePlanRequestCreateMutationOptions,
  getOwnersMePlanRequestRetrieveQueryKey,
  getOwnersMePlanRequestStartCreateMutationOptions,
  getOwnersMePlanRetrieveQueryKey,
  getOwnersMePlanRetrieveQueryOptions,
  getPlanRequestsListQueryKey,
  getPlanRequestsListQueryOptions,
  getPlanRequestsUpdateMutationOptions,
  getPlansListQueryOptions,
  ownersMePlanRequestRetrieve,
} from "@mtt/contracts/api";
import { queryOptions } from "@tanstack/react-query";
import { readApiError } from "@/lib/api-errors";

export const planRepository = {
  /** The caller's plan, its limits and what the account uses. */
  mine: getOwnersMePlanRetrieveQueryOptions,
  mineKey: getOwnersMePlanRetrieveQueryKey,
  /** Every plan open to requests, for the request form. */
  list: getPlansListQueryOptions,
  /** The caller's latest request, or `null` when they never asked. */
  myRequest: myPlanRequestQuery,
  myRequestKey: getOwnersMePlanRequestRetrieveQueryKey,
  request: getOwnersMePlanRequestCreateMutationOptions,
  start: getOwnersMePlanRequestStartCreateMutationOptions,
  /** Superusers only. */
  requests: getPlanRequestsListQueryOptions,
  requestsKey: getPlanRequestsListQueryKey,
  decide: getPlanRequestsUpdateMutationOptions,
};

/**
 * The API answers 404 when the caller never asked. That's an answer rather than a
 * failure, so it's cached as `null` instead of being refetched on every visit.
 */
function myPlanRequestQuery() {
  return queryOptions({
    queryKey: getOwnersMePlanRequestRetrieveQueryKey(),
    queryFn: async ({ signal }) => {
      try {
        return await ownersMePlanRequestRetrieve({ signal });
      } catch (error) {
        if (readApiError(error).status === 404) {
          return null;
        }
        throw error;
      }
    },
  });
}
