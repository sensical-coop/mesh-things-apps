import type { SourceRead } from "@mtt/contracts";
import type { TermsStanding } from "@mtt/domain/terms/status";
import { termsStanding } from "@mtt/domain/terms/Terms";
import type { TermsLocale } from "@mtt/domain/terms/Terms";

export type GrantTermsRow = Pick<SourceRead, "terms_accepted_version" | "terms_expires_at" | "paused_at">;

/** A source's or a sink's terms against the version served now. */
export function grantTermsStanding(grant: GrantTermsRow, currentVersion: string | undefined): TermsStanding {
  return termsStanding({
    acceptedVersion: grant.terms_accepted_version,
    expiresAt: grant.terms_expires_at,
    pausedAt: grant.paused_at,
    currentVersion,
    now: new Date(),
  });
}

export type TermsAcceptance = { version: string; locale: TermsLocale };

export type TermsFields = { terms_version: string; terms_locale: TermsLocale };

export function termsFields(acceptance: TermsAcceptance): TermsFields {
  return { terms_version: acceptance.version, terms_locale: acceptance.locale };
}

/** The API serves `en` and `es`; any other console language gets English. */
export function termsLocale(intlLocale: string): TermsLocale {
  return intlLocale.toLowerCase().startsWith("es") ? "es" : "en";
}

/** Every statement the API sent must be ticked; an empty list accepts nothing. */
export function allStatementsAccepted(statementIds: ReadonlyArray<string>, accepted: ReadonlySet<string>): boolean {
  return statementIds.length > 0 && statementIds.every((id) => accepted.has(id));
}

/**
 * Whether this instance asks for terms, from the answer to `GET /terms`. A self-hosted
 * instance (REGISTRY__TERMS_ENFORCED=false) answers 404 on every terms route. Unknown
 * (still loading, or another error) is `undefined`, and callers treat it as enforced:
 * the console never skips terms on a mere network error.
 */
export function termsEnforcedFrom(state: { loaded: boolean; errorStatus: number | undefined }): boolean | undefined {
  if (state.loaded) {
    return true;
  }
  if (state.errorStatus === 404) {
    return false;
  }
  return undefined;
}
