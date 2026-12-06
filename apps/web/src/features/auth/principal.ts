import type { OwnerProfile } from "@mtt/contracts";
import { canManageSources, roleFromFlags } from "@mtt/domain/authz/authz";
import type { Principal } from "@mtt/domain/authz/authz";

type Caller = Pick<OwnerProfile, "id" | "role" | "is_superuser" | "is_staff" | "is_active">;

/** The caller as the domain's permission rules see it. */
export function principalOf(me: Caller): Principal {
  return {
    id: me.id,
    role: roleFromFlags({ isSuperuser: me.is_superuser, isStaff: me.is_staff, role: me.role }),
    isActive: me.is_active,
  };
}

/** Operators and superusers: they manage sources and sinks, and open the archive. */
export function isOperator(me: Caller): boolean {
  return canManageSources(principalOf(me));
}
