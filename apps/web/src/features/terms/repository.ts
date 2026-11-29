import type { Mesh, SinkRead, SourceRead } from "@mtt/contracts";
import {
  meshesTermsAcceptanceCreate,
  getMeshesTermsRetrieveQueryOptions,
  getOwnersMeTermsAcceptanceCreateMutationOptions,
  sinksTermsAcceptanceCreate,
  getSinksTermsRetrieveQueryOptions,
  sourcesTermsAcceptanceCreate,
  getSourcesTermsRetrieveQueryOptions,
  getTermsRetrieveQueryOptions,
} from "@mtt/contracts/api";
import { readApiError } from "@/lib/api-errors";
import type { TermsLocale } from "@/features/terms/model";

type TermsFields = { terms_version: string; terms_locale: TermsLocale };

/** The mesh, source or sink a renewal answers with. */
export type TermsRenewed = { mesh: Mesh; source: SourceRead; sink: SinkRead };
export type RenewKind = keyof TermsRenewed;

/** Accepting the current terms again for one mesh, source or sink, by its id. */
const renew: { [K in RenewKind]: (id: string, data: TermsFields) => Promise<TermsRenewed[K]> } = {
  mesh: meshesTermsAcceptanceCreate,
  source: sourcesTermsAcceptanceCreate,
  sink: sinksTermsAcceptanceCreate,
};

/** The API owns the terms: their text and version come from these routes. */
export const termsRepository = {
  /** Account terms, accepted at signup; readable without an account. They don't lapse. */
  account: getTermsRetrieveQueryOptions,
  /** Mesh terms, accepted per mesh on the default broker. */
  mesh: getMeshesTermsRetrieveQueryOptions,
  /** Source terms, accepted per source; operators only. */
  source: getSourcesTermsRetrieveQueryOptions,
  /** Sink terms, accepted per sink; operators only. */
  sink: getSinksTermsRetrieveQueryOptions,
  acceptAccount: getOwnersMeTermsAcceptanceCreateMutationOptions,
  renew,
};

/**
 * The account terms, which also tell whether this instance asks for terms at all
 * (`GET /terms` answers 404 when it doesn't). One shared, long-lived query; a 404 is
 * an answer, not a failure, so it isn't retried.
 */
export function accountTermsQuery(locale: TermsLocale) {
  return {
    ...getTermsRetrieveQueryOptions({ locale }),
    retry: (failures: number, error: unknown) => readApiError(error).status !== 404 && failures < 3,
    staleTime: 5 * 60_000,
  };
}
