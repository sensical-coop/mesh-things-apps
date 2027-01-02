import type { OwnerPlan, Plan, PlanRequest } from "@mtt/contracts";
import { planRequestCreateMonthsMax, planRequestCreateMonthsMin } from "@mtt/contracts";
import { OperatorRequestFilter, OperatorRequestStatus } from "@mtt/domain/operator-request/status";

export const PLAN_MONTHS_MIN = planRequestCreateMonthsMin;
export const PLAN_MONTHS_MAX = planRequestCreateMonthsMax;

export const PLAN_LIMITS = ["meshes", "active_devices", "sources", "sinks"] as const;

export type PlanLimit = (typeof PLAN_LIMITS)[number];

/** The plan an account is on without a grant, and returns to when one ends. */
const FREE = "free";

/** The plan whose limits are settled with each account, so none of them reads as unlimited. */
export const CUSTOM = "custom";

export type PlanLimits = Pick<Plan, `max_${PlanLimit}`>;

/** Whether the account holds more of something than its plan includes, as it can after a plan ends. */
export function isOverLimit(plan: Pick<OwnerPlan, "limits" | "usage">, kind: PlanLimit): boolean {
  const limit = plan.limits[kind];
  return limit !== null && plan.usage[kind] > limit;
}

/** Whether a plan from the catalog allows less of something than the account already uses. */
export function fallsShort(plan: PlanLimits, usage: OwnerPlan["usage"], kind: PlanLimit): boolean {
  const limit = plan[`max_${kind}`];
  return limit != null && usage[kind] > limit;
}

/** The whole months a year paid at once saves over paying each month. */
export function monthsFree({ monthly_price: monthly, yearly_price: yearly }: Plan): number {
  return Number(monthly) > 0 && yearly != null ? Math.max(0, Math.floor(12 - Number(yearly) / Number(monthly))) : 0;
}

/** When something was last refused for a limit that is still full; `undefined` when nothing was. */
export function lastRefusedAt(
  { limits, usage, limit_hits }: Pick<OwnerPlan, "limits" | "usage" | "limit_hits">,
  kind: PlanLimit,
): string | undefined {
  const limit = limits[kind];
  return limit !== null && usage[kind] >= limit ? limit_hits.find((hit) => hit.kind === kind)?.last_at : undefined;
}

/** Whether the plan leaves room to allow another device. */
export function hasDeviceRoom({ limits, usage }: Pick<OwnerPlan, "limits" | "usage">): boolean {
  return limits.active_devices === null || usage.active_devices < limits.active_devices;
}

/** Where a request stands for its owner: the API's status, with an approved one split by whether it started or ended. */
export const PlanRequestStage = {
  Pending: "pending",
  ReadyToStart: "ready_to_start",
  Started: "started",
  Ended: "ended",
  Rejected: "rejected",
} as const;

export type PlanRequestStage = (typeof PlanRequestStage)[keyof typeof PlanRequestStage];

export function planRequestStage(
  request: Pick<PlanRequest, "status" | "awaiting_start" | "ended_at">,
): PlanRequestStage {
  if (request.status === OperatorRequestStatus.Approved) {
    if (request.ended_at !== null) {
      return PlanRequestStage.Ended;
    }
    return request.awaiting_start ? PlanRequestStage.ReadyToStart : PlanRequestStage.Started;
  }
  return request.status === OperatorRequestStatus.Pending ? PlanRequestStage.Pending : PlanRequestStage.Rejected;
}

/** A new request can be made unless one is waiting on a superuser or on its owner to start it. */
export function canAskForPlan(request: PlanRequest | null | undefined): boolean {
  if (!request) {
    return true;
  }
  const stage = planRequestStage(request);
  return stage !== PlanRequestStage.Pending && stage !== PlanRequestStage.ReadyToStart;
}

/**
 * The plans an owner can ask for: any listed one, except the plan they are on without an end. A plan
 * with an end can be renewed, and returns to Free by itself, so Free is not offered then.
 */
export function requestablePlans<T extends { code: string }>(
  plans: ReadonlyArray<T>,
  current: Pick<OwnerPlan, "plan" | "ends_at"> | undefined,
): Array<T> {
  const ends = current?.ends_at != null;
  return plans.filter((plan) => (ends ? plan.code !== FREE : plan.code !== current?.plan.code));
}

/** Whether the account goes back to this plan when the one it is on ends. */
export function isReturnPlan(plan: { code: string }, current: Pick<OwnerPlan, "ends_at">): boolean {
  return plan.code === FREE && current.ends_at !== null;
}

/**
 * The plan to suggest: the smallest that holds what the account uses, from the next one up, or from
 * its own when it can be renewed and nothing was refused on it. Never a lower one.
 */
export function suggestedPlan<T extends PlanLimits & { code: string }>(
  plans: ReadonlyArray<T>,
  current: Pick<OwnerPlan, "plan" | "ends_at" | "limits" | "usage" | "limit_hits">,
): T | undefined {
  const at = plans.findIndex((plan) => plan.code === current.plan.code);
  if (at === -1) {
    return undefined;
  }
  const own = current.ends_at === null ? undefined : plans[at];
  const refused = PLAN_LIMITS.some((kind) => lastRefusedAt(current, kind) !== undefined);
  const candidates = plans.slice(own && !refused ? at : at + 1);
  return (
    candidates.find((plan) => !PLAN_LIMITS.some((kind) => fallsShort(plan, current.usage, kind))) ??
    candidates.at(-1) ??
    own
  );
}

/** The day a plan started at `start` ends, as the API counts it: whole calendar months, kept within a short month. */
export function planEndFrom(start: Date, months: number): Date {
  const end = new Date(start);
  end.setDate(1);
  end.setMonth(end.getMonth() + months);
  const lastDay = new Date(end.getFullYear(), end.getMonth() + 1, 0).getDate();
  end.setDate(Math.min(start.getDate(), lastDay));
  return end;
}

/** Pending, approved, rejected, then everything: the order the superusers' filter shows them. */
export const PLAN_REQUEST_STATUSES = [
  OperatorRequestStatus.Pending,
  OperatorRequestStatus.Approved,
  OperatorRequestStatus.Rejected,
  OperatorRequestFilter.All,
] as const;

export type PlanRequestStatusFilter = (typeof PLAN_REQUEST_STATUSES)[number];
