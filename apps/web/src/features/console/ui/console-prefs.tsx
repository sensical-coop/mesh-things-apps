import { nextLocale } from "@mtt/features/locale/locale";
import { useLocale } from "@mtt/features/locale/use-locale";
import { ThemeToggleButton } from "@mtt/features/theme/ui/theme-toggle-button";
import { cycleDensity, getDensity } from "@mtt/ui/density";
import { cx } from "@mtt/ui/utils";
import { RiLineHeight, RiScales3Line } from "@remixicon/react";
import { Link } from "@tanstack/react-router";
import { useState } from "react";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { IconTooltip } from "@/components/icon-tooltip";
import { routes } from "@/router";

const prefClass =
  "flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-full text-foreground-icon-secondary outline-hidden transition-colors hover:bg-background-primary-hover hover:text-foreground-icon-primary focus-visible:ring-2 focus-visible:ring-border-focus-ring";

export function ConsolePrefs({ onNavigate }: { onNavigate?: () => void }): ReactElement {
  const { formatMessage } = useIntl();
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
  const languageLabel = formatMessage({ id: "common.languageSwitcher.label", defaultMessage: "Change language" });

  return (
    <div className="flex items-center gap-1 group-data-[collapsed=true]/sidebar:flex-col">
      <IconTooltip label={termsLabel}>
        <Link to={routes.terms} onClick={onNavigate} className={prefClass} aria-label={termsLabel}>
          <RiScales3Line aria-hidden className="size-4" />
        </Link>
      </IconTooltip>
      <ThemeToggleButton iconClass={prefClass} />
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
          onClick={() => setLocale(nextLocale(locale))}
        >
          {locale}
        </button>
      </IconTooltip>
    </div>
  );
}
