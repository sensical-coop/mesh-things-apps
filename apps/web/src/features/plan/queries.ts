import type { PlanRequestsListParams } from "@mtt/contracts";
import { useQuery } from "@tanstack/react-query";
import { planRepository } from "./repository";

export function usePlanRequestsQuery(params?: PlanRequestsListParams) {
  return useQuery(planRepository.requests(params));
}
