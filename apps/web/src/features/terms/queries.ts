import { useQuery } from "@tanstack/react-query";
import { useIntl } from "react-intl";
import { termsLocale } from "./model";
import { accountTermsQuery, termsRepository } from "./repository";

export function useAccountTermsQuery() {
  const { locale } = useIntl();
  return useQuery(accountTermsQuery(termsLocale(locale)));
}

export function useMeshTermsQuery(enabled = true) {
  const { locale } = useIntl();
  return useQuery({ ...termsRepository.mesh({ locale: termsLocale(locale) }), enabled });
}

export function useSourceTermsQuery(enabled = true) {
  const { locale } = useIntl();
  return useQuery({ ...termsRepository.source({ locale: termsLocale(locale) }), enabled });
}

export function useSinkTermsQuery(enabled = true) {
  const { locale } = useIntl();
  return useQuery({ ...termsRepository.sink({ locale: termsLocale(locale) }), enabled });
}
