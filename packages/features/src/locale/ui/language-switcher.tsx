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

export function LanguageSwitcher(): ReactElement {
  const [locale, setLocale] = useLocale();
  const { formatMessage } = useIntl();

  return (
    <Button
      type="button"
      variant="secondary"
      size="xs"
      aria-label={formatMessage({ id: "common.languageSwitcher.label", defaultMessage: "Change language" })}
      onClick={() => setLocale(nextLocale(locale))}
    >
      {LOCALE_LABELS[locale]}
    </Button>
  );
}
