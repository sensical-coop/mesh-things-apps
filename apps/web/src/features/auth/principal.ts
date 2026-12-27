import type { OwnerRead } from "@mtt/contracts";
import {
  canDecideOperatorRequests as decideRequests,
  canDecidePlanRequests as decidePlanRequests,
  canManageSources,
  canRequestOperator as requestOperator,
  canRequestPlan as requestPlan,
  canSeeDataDeletions as seeDeletions,
  roleFromFlags,
} from "@mtt/domain/authz/authz";
import type { Principal } from "@mtt/domain/authz/authz";

export type Caller = Pick<OwnerRead, "id" | "role" | "is_superuser" | "is_staff" | "is_active">;

/** The caller as the domain's permission rules see it; undefined while `me` loads, which they all refuse. */
export function principalOf(me: Caller | undefined): Principal | undefined {
  return (
    me && {
      id: me.id,
      role: roleFromFlags({ isSuperuser: me.is_superuser, isStaff: me.is_staff, role: me.role }),
      isActive: me.is_active,
    }
  );
}

const forCaller = (allows: (actor: Principal | undefined) => boolean) => (me: Caller | undefined) =>
  allows(principalOf(me));

/** Operators and superusers: they manage sources and sinks, and open the archive. */
export const isOperator = forCaller(canManageSources);
export const canRequestOperator = forCaller(requestOperator);
export const canDecideOperatorRequests = forCaller(decideRequests);
export const canRequestPlan = forCaller(requestPlan);
export const canDecidePlanRequests = forCaller(decidePlanRequests);
export const canSeeDataDeletions = forCaller(seeDeletions);
