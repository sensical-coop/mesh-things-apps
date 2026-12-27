import type { OwnerPlan, PlanRequest } from "@mtt/contracts";
import { planRequestCreateMonthsMax, planRequestCreateMonthsMin } from "@mtt/contracts";
import { OperatorRequestFilter, OperatorRequestStatus } from "@mtt/domain/operator-request/status";

export const PLAN_MONTHS_MIN = planRequestCreateMonthsMin;
export const PLAN_MONTHS_MAX = planRequestCreateMonthsMax;

export const PLAN_LIMITS = ["meshes", "active_devices", "sources", "sinks"] as const;

/** Whether the account holds more of something than its plan includes, as it can after a plan ends. */
export function isOverLimit(plan: Pick<OwnerPlan, "limits" | "usage">, kind: (typeof PLAN_LIMITS)[number]): boolean {
  const limit = plan.limits[kind];
  return limit !== null && plan.usage[kind] > limit;
}

/** Whether a higher plan would help: the account is on Free, or has used up something its plan includes. */
export function needsHigherPlan(plan: Pick<OwnerPlan, "granted" | "limits" | "usage">): boolean {
  return (
    !plan.granted ||
    PLAN_LIMITS.some((kind) => {
      const limit = plan.limits[kind];
      return limit !== null && plan.usage[kind] > 0 && plan.usage[kind] >= limit;
    })
  );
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
 * The plans an owner can ask for: any listed one, except the plan they are on, which they can only
 * ask for again to renew it while it has an end.
 */
export function requestablePlans<T extends { code: string }>(
  plans: ReadonlyArray<T>,
  current: Pick<OwnerPlan, "plan" | "ends_at"> | undefined,
): Array<T> {
  return plans.filter((plan) => plan.code !== current?.plan.code || current.ends_at !== null);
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
