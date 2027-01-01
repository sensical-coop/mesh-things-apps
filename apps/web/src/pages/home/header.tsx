import { MeshThingsLogo } from "@mtt/features/brand/ui/mesh-things-logo";
import { LanguageSwitcher } from "@mtt/features/locale/ui/language-switcher";
import { ThemeToggleButton } from "@mtt/features/theme/ui/theme-toggle-button";
import { Link } from "@tanstack/react-router";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { useScrolled } from "@/lib/use-scrolled";
import { routes } from "@/router";
import { LandingMobileMenu } from "./mobile-menu";
import { LandingNav } from "./nav";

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
            <LandingNav className="mr-3 hidden gap-7 lg:flex" />
            <div className="hidden items-center gap-4 lg:flex">
              <LanguageSwitcher textClass="landing-control" />
              <ThemeToggleButton iconClass="landing-control" />
              <Link to={routes.login} className="landing-link">
                {formatMessage({ id: "page.home.header.signIn", defaultMessage: "Sign in" })}
              </Link>
            </div>
            <Link
              to={routes.signup}
              className="landing-button landing-button-coral landing-button-small hidden sm:block"
            >
              {formatMessage({ id: "page.home.plans.start", defaultMessage: "Start for free" })}
            </Link>
            <LandingMobileMenu />
          </div>
        </div>
      </div>
    </header>
  );
}
