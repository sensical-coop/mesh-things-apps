import type { TermsKind } from "@mtt/domain/terms/Terms";
import { useQuery } from "@tanstack/react-query";
import { useIntl } from "react-intl";
import { termsLocale } from "./model";
import { termsRepository } from "./repository";

/** The terms of `kind` as the API serves them, in the console's language. */
export function useTermsQuery(kind: TermsKind, enabled = true) {
  const { locale } = useIntl();
  const query = { locale: termsLocale(locale) };
  const options = {
    account: termsRepository.account(query),
    mesh: termsRepository.mesh(query),
    source: termsRepository.source(query),
    sink: termsRepository.sink(query),
  }[kind];
  return useQuery({ ...options, enabled });
}

export function useAccountTermsQuery() {
  return useTermsQuery("account");
}

export function useMeshTermsQuery(enabled = true) {
  return useTermsQuery("mesh", enabled);
}
