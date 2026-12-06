import { DEFAULT_LOCALE } from "@mtt/features/locale/locale";
import type { Locale } from "@mtt/features/locale/locale";
import { use } from "react";
import type { ReactElement, ReactNode } from "react";
import { IntlProvider } from "react-intl";
import { loadedMessages, loadMessages } from "@/lib/messages";

/** react-intl in `locale`. Suspends until that language's catalog has downloaded. */
export function LocaleProvider({ locale, children }: { locale: Locale; children: ReactNode }): ReactElement {
  const messages = loadedMessages(locale) ?? use(loadMessages(locale));
  return (
    <IntlProvider key={locale} locale={locale} defaultLocale={DEFAULT_LOCALE} messages={messages}>
      {children}
    </IntlProvider>
  );
}
