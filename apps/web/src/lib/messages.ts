import type { Locale } from "@mtt/features/locale/locale";

type Messages = Record<string, string>;

// Each catalog is its own chunk: only the language in use downloads.
const catalogs: Record<Locale, () => Promise<{ default: Messages }>> = {
  en: () => import("@/locales/en.json"),
  es: () => import("@/locales/es.json"),
};
const loading = new Map<Locale, Promise<Messages>>();
const loaded = new Map<Locale, Messages>();

/** The locale's messages, fetched once: every call returns the same promise, so `use()` can read it. */
export function loadMessages(locale: Locale): Promise<Messages> {
  let messages = loading.get(locale);
  if (!messages) {
    messages = catalogs[locale]().then(
      ({ default: catalog }) => {
        loaded.set(locale, catalog);
        return catalog;
      },
      // shortcut: a catalog that fails to download leaves the English defaults until the page reloads.
      () => ({}),
    );
    loading.set(locale, messages);
  }
  return messages;
}

/** The locale's messages if they have already downloaded, so a render needn't suspend for them. */
export function loadedMessages(locale: Locale): Messages | undefined {
  return loaded.get(locale);
}
