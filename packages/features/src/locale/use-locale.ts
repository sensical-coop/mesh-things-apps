import { useSyncExternalStore } from "react";
import { getLocale, LOCALE_EVENT, setLocale } from "./locale.ts";
import type { Locale } from "./locale.ts";

function subscribeLocale(onStoreChange: () => void): () => void {
  globalThis.addEventListener(LOCALE_EVENT, onStoreChange);
  return () => globalThis.removeEventListener(LOCALE_EVENT, onStoreChange);
}

export function useLocale(): [Locale, (locale: Locale) => void] {
  const locale = useSyncExternalStore(subscribeLocale, getLocale, getLocale);
  return [locale, setLocale];
}
