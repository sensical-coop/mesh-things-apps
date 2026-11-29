import type { OwnerProfile } from "@mtt/contracts";
import { useMeQuery } from "@/features/auth/queries";
import { canManageSources } from "@mtt/domain/authz/authz";
import { principalOf } from "@/features/auth/principal";

/** The signed-in owner and its roles, from the one shared `GET /owners/me` query. */
export function useMe(): {
  me: OwnerProfile | undefined;
  isSuperuser: boolean;
  isOperator: boolean;
  meId: string | undefined;
} {
  const me = useMeQuery();
  return {
    me: me.data,
    isSuperuser: me.data?.is_superuser === true,
    isOperator: me.data !== undefined && canManageSources(principalOf(me.data)),
    meId: me.data?.id,
  };
}
