import type { PlanRequestsListParams } from "@mtt/contracts";
import { useQuery } from "@tanstack/react-query";
import { canRequestPlan } from "@/features/auth/principal";
import { useMe } from "@/features/auth/use-me";
import { PlanRequestStage, planRequestStage } from "./model";
import { planRepository } from "./repository";

/** Only superusers may ask. */
export function usePlanRequestsQuery(params?: PlanRequestsListParams, enabled = true) {
  return useQuery({ ...planRepository.requests(params), enabled });
}

/** The caller's plan. Not asked for a superuser, whom no plan limits. */
export function useMyPlanQuery() {
  const { me } = useMe();
  return useQuery({ ...planRepository.mine(), enabled: canRequestPlan(me) });
}

/**
 * The caller's latest request, on an instance that limits its accounts. While it waits on a
 * superuser it is asked for again now and then, so an approval shows up without a reload.
 */
export function useMyPlanRequestQuery() {
  const limited = useMyPlanQuery().data?.limits_enabled === true;
  return useQuery({
    ...planRepository.myRequest(),
    enabled: limited,
    retry: false,
    refetchInterval: (query) =>
      query.state.data && planRequestStage(query.state.data) === PlanRequestStage.Pending ? 30_000 : false,
  });
}
