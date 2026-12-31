import { Button } from "@mtt/ui/vendor/boardui/base/buttons/button";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { nextLocale } from "../locale.ts";
import type { Locale } from "../locale.ts";
import { useLocale } from "../use-locale.ts";

const LOCALE_LABELS: Record<Locale, string> = {
  en: "EN",
  es: "ES",
};

/** Switches between the app's languages: a secondary button, or with `textClass` a bare one. */
export function LanguageSwitcher({ textClass }: { textClass?: string }): ReactElement {
  const [locale, setLocale] = useLocale();
  const { formatMessage } = useIntl();

  const label = formatMessage({ id: "common.languageSwitcher.label", defaultMessage: "Change language" });
  const change = () => setLocale(nextLocale(locale));

  if (textClass) {
    return (
      <button type="button" className={textClass} aria-label={label} onClick={change}>
        {LOCALE_LABELS[locale]}
      </button>
    );
  }
  return (
    <Button type="button" variant="secondary" size="xs" aria-label={label} onClick={change}>
      {LOCALE_LABELS[locale]}
    </Button>
  );
}
