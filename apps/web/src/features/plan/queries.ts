import type { PlanRequestsListParams } from "@mtt/contracts";
import { useQuery } from "@tanstack/react-query";
import { planRepository } from "./repository";

/** Only superusers may ask. */
export function usePlanRequestsQuery(params?: PlanRequestsListParams, enabled = true) {
  return useQuery({ ...planRepository.requests(params), enabled });
}
