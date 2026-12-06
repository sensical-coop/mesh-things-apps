import type { TermsStanding } from "@mtt/domain/terms/status";
import { termsStanding } from "@mtt/domain/terms/Terms";
import { useMe } from "@/features/auth/use-me";
import { useAccountTermsQuery } from "@/features/terms/queries";
import { useTermsEnforced } from "@/features/terms/use-terms-enforced";

/**
 * The signed-in owner's account terms against the version served now. They never lapse.
 * Undefined while unknown, and on an instance that asks for no terms.
 */
export function useAccountTermsStanding(): TermsStanding | undefined {
  const { me } = useMe();
  const enforced = useTermsEnforced();
  const current = useAccountTermsQuery();
  if (!me || enforced !== true) {
    return undefined;
  }
  return termsStanding({
    acceptedVersion: me.terms_accepted_version,
    expiresAt: null,
    pausedAt: null,
    currentVersion: current.data?.version,
    now: new Date(),
  });
}
