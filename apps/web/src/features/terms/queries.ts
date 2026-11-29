import { useQuery } from "@tanstack/react-query";
import { termsLocale } from "./model";
import { termsRepository } from "./repository";

export function useMeshTermsQuery(intlLocale: string, enabled = true) {
  return useQuery({ ...termsRepository.mesh({ locale: termsLocale(intlLocale) }), enabled });
}

export function useSourceTermsQuery(intlLocale: string, enabled = true) {
  return useQuery({ ...termsRepository.source({ locale: termsLocale(intlLocale) }), enabled });
}

export function useSinkTermsQuery(intlLocale: string, enabled = true) {
  return useQuery({ ...termsRepository.sink({ locale: termsLocale(intlLocale) }), enabled });
}
