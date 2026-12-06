import { termsEnforcedFrom } from "@/features/terms/model";
import { useAccountTermsQuery } from "@/features/terms/queries";
import { readApiError } from "@/lib/api-errors";

/**
 * Whether this instance asks for terms: `true`, `false` (a self-hosted instance with
 * REGISTRY__TERMS_ENFORCED=false), or `undefined` while unknown, which callers treat as
 * enforced. Readable without an account, so signup can use it too.
 */
export function useTermsEnforced(): boolean | undefined {
  const account = useAccountTermsQuery();
  return termsEnforcedFrom({
    loaded: account.data !== undefined,
    errorStatus: account.error ? readApiError(account.error).status : undefined,
  });
}
