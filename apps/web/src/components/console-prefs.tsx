import { SUPPORTED_LOCALES } from "@mtt/features/locale/locale";
import { useLocale } from "@mtt/features/locale/use-locale";
import { cycleDensity, getDensity } from "@mtt/ui/density";
import { useTheme } from "@mtt/ui/hooks/use-theme";
import { toggleTheme } from "@mtt/ui/theme";
import { cx } from "@mtt/ui/utils";
import { RiLineHeight, RiMoonLine, RiScales3Line, RiSunLine } from "@remixicon/react";
import { Link } from "@tanstack/react-router";
import { useState } from "react";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { IconTooltip } from "@/components/icon-tooltip";
import { routes } from "@/router";

const prefClass =
  "flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-full text-foreground-icon-secondary outline-hidden transition-colors hover:bg-background-primary-hover hover:text-foreground-icon-primary focus-visible:ring-2 focus-visible:ring-border-focus-ring";

/** Terms, theme, table density and language: a row of icons above the account, a column when the rail is folded. */
export function ConsolePrefs({ onNavigate }: { onNavigate?: () => void }): ReactElement {
  const { formatMessage } = useIntl();
  const theme = useTheme();
  const [locale, setLocale] = useLocale();
  const [density, setDensity] = useState(getDensity);
  const densityLabel = formatMessage(
    {
      id: "common.densitySwitcher.label",
      defaultMessage:
        "Table rows: {density, select, compact {compact} comfortable {comfortable} other {default}}. Change height",
    },
    { density },
  );
  const termsLabel = formatMessage({ id: "console.nav.terms", defaultMessage: "Terms" });
  const themeLabel = formatMessage({ id: "common.themeToggle.label", defaultMessage: "Toggle color theme" });
  const languageLabel = formatMessage({ id: "common.languageSwitcher.label", defaultMessage: "Change language" });
  const nextLocale = SUPPORTED_LOCALES[(SUPPORTED_LOCALES.indexOf(locale) + 1) % SUPPORTED_LOCALES.length] ?? locale;

  return (
    <div className="flex items-center gap-1 group-data-[collapsed=true]/sidebar:flex-col">
      <IconTooltip label={termsLabel}>
        <Link to={routes.terms} onClick={onNavigate} className={prefClass} aria-label={termsLabel}>
          <RiScales3Line aria-hidden className="size-4" />
        </Link>
      </IconTooltip>
      <IconTooltip label={themeLabel}>
        <button type="button" className={prefClass} aria-label={themeLabel} onClick={() => toggleTheme()}>
          {theme === "dark" ? (
            <RiSunLine aria-hidden className="size-4" />
          ) : (
            <RiMoonLine aria-hidden className="size-4" />
          )}
        </button>
      </IconTooltip>
      <IconTooltip label={densityLabel}>
        <button
          type="button"
          className={prefClass}
          aria-label={densityLabel}
          onClick={() => setDensity(cycleDensity())}
        >
          <RiLineHeight aria-hidden className="size-4" />
        </button>
      </IconTooltip>
      <IconTooltip label={languageLabel}>
        <button
          type="button"
          className={cx(prefClass, "text-caption-1-medium uppercase")}
          aria-label={languageLabel}
          onClick={() => setLocale(nextLocale)}
        >
          {locale}
        </button>
      </IconTooltip>
    </div>
  );
}
