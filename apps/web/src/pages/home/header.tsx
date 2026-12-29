import { MeshThingsLogo } from "@mtt/features/brand/ui/mesh-things-logo";
import { LanguageSwitcher } from "@mtt/features/locale/ui/language-switcher";
import { ThemeToggleButton } from "@mtt/features/theme/ui/theme-toggle-button";
import { Link } from "@tanstack/react-router";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { API_REPOSITORY, LANDING_SECTIONS } from "@/lib/site";
import { routes } from "@/router";

export function LandingHeader(): ReactElement {
  const { formatMessage } = useIntl();
  return (
    <header className="landing-wrap relative z-10 flex h-18 items-center justify-between gap-5 pt-6">
      <Link to={routes.home} aria-label="Mesh Things" className="landing-link w-67 min-w-0 shrink">
        <MeshThingsLogo className="w-full" />
      </Link>
      <div className="flex shrink-0 items-center gap-2 whitespace-nowrap sm:gap-4">
        <nav
          aria-label={formatMessage({ id: "page.home.header.navLabel", defaultMessage: "Main" })}
          className="mr-3 hidden gap-7 xl:flex"
        >
          <a href={`#${LANDING_SECTIONS.features}`} className="landing-link">
            {formatMessage({ id: "page.home.header.features", defaultMessage: "Features" })}
          </a>
          <a href={`#${LANDING_SECTIONS.how}`} className="landing-link">
            {formatMessage({ id: "page.home.header.howItWorks", defaultMessage: "How it works" })}
          </a>
          <a href={`#${LANDING_SECTIONS.plans}`} className="landing-link">
            {formatMessage({ id: "page.home.header.plans", defaultMessage: "Plans" })}
          </a>
          <a href={`#${LANDING_SECTIONS.faq}`} className="landing-link">
            {formatMessage({ id: "page.home.header.faq", defaultMessage: "FAQ" })}
          </a>
          <a href={routes.docs} className="landing-link">
            {formatMessage({ id: "common.navigation.docs", defaultMessage: "Docs" })}
          </a>
          <a href={API_REPOSITORY} className="landing-link">
            {"GitHub"}
          </a>
        </nav>
        <LanguageSwitcher textClass="landing-control" />
        <ThemeToggleButton iconClass="landing-control" />
        <Link to={routes.login} className="landing-link">
          {formatMessage({ id: "page.home.header.signIn", defaultMessage: "Sign in" })}
        </Link>
      </div>
    </header>
  );
}
