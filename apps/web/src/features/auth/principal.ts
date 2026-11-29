import type { OwnerProfile } from "@mtt/contracts";
import { roleFromFlags, type Principal } from "@mtt/domain/authz/authz";

/** The caller as the domain's permission rules see it. */
export function principalOf(me: Pick<OwnerProfile, "id" | "role" | "is_superuser" | "is_staff" | "is_active">): Principal {
  return {
    id: me.id,
    role: roleFromFlags({ isSuperuser: me.is_superuser, isStaff: me.is_staff, role: me.role }),
    isActive: me.is_active,
  };
}
