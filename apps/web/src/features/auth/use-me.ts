import type { OwnerRead } from "@mtt/contracts";
import { isOperator } from "@/features/auth/principal";
import { useMeQuery } from "@/features/auth/queries";

export function useMe(): {
  me: OwnerRead | undefined;
  isSuperuser: boolean;
  isOperator: boolean;
} {
  const { data: me } = useMeQuery();
  return {
    me,
    isSuperuser: me?.is_superuser === true,
    isOperator: isOperator(me),
  };
}
