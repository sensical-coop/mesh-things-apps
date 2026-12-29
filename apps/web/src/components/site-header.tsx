import { MeshThingsLogo } from "@mtt/features/brand/ui/mesh-things-logo";
import { LanguageSwitcher } from "@mtt/features/locale/ui/language-switcher";
import { ThemeToggleButton } from "@mtt/features/theme/ui/theme-toggle-button";
import { cx } from "@mtt/ui/utils";
import { Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { RouterButtonLink } from "@/components/router-button-link";
import { siteLinkClass } from "@/lib/link-class";
import { routes } from "@/router";

export function SiteHeader(): ReactElement {
  const { formatMessage } = useIntl();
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
      <div className="mx-auto flex h-14 w-full max-w-full items-center justify-between px-0 sm:h-16 sm:max-w-4xl sm:px-4">
        <Link
          to={routes.home}
          aria-label="Mesh Things"
          className="shrink-0 rounded-full outline-hidden focus-visible:ring-2 focus-visible:ring-border-focus-ring"
        >
          <MeshThingsLogo className="w-32" />
        </Link>
        <div className="flex items-center gap-2">
          <a href={routes.docs} className={cx("p-2", siteLinkClass)}>
            {formatMessage({ id: "common.navigation.docs", defaultMessage: "Docs" })}
          </a>
          <LanguageSwitcher />
          <ThemeToggleButton />
          <RouterButtonLink to={routes.login} size="xs">
            {formatMessage({ id: "page.home.header.signIn", defaultMessage: "Sign in" })}
          </RouterButtonLink>
        </div>
      </div>
    </header>
  );
}
