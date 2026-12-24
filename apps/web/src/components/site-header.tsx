import { BrandMark } from "@mtt/features/brand/ui/brand-mark";
import { LanguageSwitcher } from "@mtt/features/locale/ui/language-switcher";
import { useTheme } from "@mtt/ui/hooks/use-theme";
import { toggleTheme } from "@mtt/ui/theme";
import { Button } from "@mtt/ui/vendor/boardui/base/buttons/button";
import { RiMoonLine, RiSunLine } from "@remixicon/react";
import { Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import type { ReactElement, ReactNode } from "react";
import { useIntl } from "react-intl";
import { RouterButtonLink } from "@/components/router-button-link";
import { routes } from "@/router";

/** Sticky top bar of the public pages: logo, docs, language, theme, sign in. `nav` sits next to the logo. */
export function SiteHeader({ nav }: { nav?: ReactNode }): ReactElement {
  const { formatMessage } = useIntl();
  const theme = useTheme();
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      data-scrolled={scrolled}
      className="sticky top-0 z-sticky h-14 w-full border-b border-transparent px-4 data-[scrolled=true]:border-border-button-default data-[scrolled=true]:bg-background-full sm:h-16 sm:px-6"
    >
      <div className="relative mx-auto flex h-14 w-full max-w-full items-center justify-between px-0 sm:h-16 sm:max-w-4xl sm:px-4">
        <div className="relative z-10 flex items-center gap-7">
          <Link
            to={routes.home}
            aria-label="Sensical"
            className="shrink-0 rounded-full outline-hidden focus-visible:ring-2 focus-visible:ring-border-focus-ring"
          >
            <BrandMark />
          </Link>
          {nav}
        </div>
        <div className="relative z-10 flex items-center gap-2">
          <a
            href={routes.docs}
            className="rounded-full p-2 text-body-medium text-text-secondary outline-hidden hover:text-text-primary focus-visible:ring-2 focus-visible:ring-border-focus-ring"
          >
            {formatMessage({ id: "common.navigation.docs", defaultMessage: "Docs" })}
          </a>
          <LanguageSwitcher />
          <Button
            type="button"
            variant="secondary"
            size="small"
            iconOnly
            leadingIcon={theme === "dark" ? RiSunLine : RiMoonLine}
            aria-label={formatMessage({ id: "common.themeToggle.label", defaultMessage: "Toggle color theme" })}
            onClick={() => {
              toggleTheme();
            }}
          />
          <RouterButtonLink to={routes.login} size="small">
            {formatMessage({ id: "page.home.header.signIn", defaultMessage: "Sign in" })}
          </RouterButtonLink>
        </div>
      </div>
    </header>
  );
}
