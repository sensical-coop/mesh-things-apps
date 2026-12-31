import { MeshThingsLogo } from "@mtt/features/brand/ui/mesh-things-logo";
import { LanguageSwitcher } from "@mtt/features/locale/ui/language-switcher";
import { ThemeToggleButton } from "@mtt/features/theme/ui/theme-toggle-button";
import { Link } from "@tanstack/react-router";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { NewTabLink } from "@/components/new-tab-link";
import { LANDING_SECTIONS } from "@/lib/site";
import { useScrolled } from "@/lib/use-scrolled";
import { routes } from "@/router";

export function LandingHeader(): ReactElement {
  const { formatMessage } = useIntl();
  const scrolled = useScrolled();
  return (
    <header data-scrolled={scrolled} className="landing-header sticky top-0 z-sticky h-21">
      <div className="landing-header-bar">
        <div className="landing-wrap flex h-full items-center justify-between gap-5">
          <Link to={routes.home} aria-label="Mesh Things" className="landing-logo">
            <MeshThingsLogo className="w-full" />
          </Link>
          <div className="flex shrink-0 items-center gap-2 whitespace-nowrap sm:gap-4">
            <nav
              aria-label={formatMessage({ id: "page.home.header.navLabel", defaultMessage: "Main" })}
              className="mr-3 hidden gap-7 lg:flex"
            >
              <a href={`#${LANDING_SECTIONS.readings}`} className="landing-link">
                {formatMessage({ id: "page.home.header.features", defaultMessage: "Features" })}
              </a>
              <a href={`#${LANDING_SECTIONS.plans}`} className="landing-link">
                {formatMessage({ id: "page.home.header.plans", defaultMessage: "Plans" })}
              </a>
              <a href={`#${LANDING_SECTIONS.faq}`} className="landing-link">
                {formatMessage({ id: "page.home.header.faq", defaultMessage: "FAQ" })}
              </a>
              <NewTabLink href={routes.docs} className="landing-link">
                {formatMessage({ id: "common.navigation.docs", defaultMessage: "Docs" })}
              </NewTabLink>
            </nav>
            <LanguageSwitcher textClass="landing-control" />
            <ThemeToggleButton iconClass="landing-control" />
            <Link to={routes.login} className="landing-button landing-button-coral landing-button-small">
              {formatMessage({ id: "page.home.header.signIn", defaultMessage: "Sign in" })}
            </Link>
          </div>
        </div>
      </div>
    </header>
  );
}
