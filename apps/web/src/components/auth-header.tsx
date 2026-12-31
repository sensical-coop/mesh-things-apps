import { MeshThingsLogo } from "@mtt/features/brand/ui/mesh-things-logo";
import { LanguageSwitcher } from "@mtt/features/locale/ui/language-switcher";
import { ThemeToggleButton } from "@mtt/features/theme/ui/theme-toggle-button";
import { Link } from "@tanstack/react-router";
import type { ReactElement } from "react";
import { routes } from "@/router";

export function AuthHeader(): ReactElement {
  return (
    <header className="pt-safe-top">
      <div className="landing-wrap flex h-21 items-center justify-between gap-5">
        <Link to={routes.home} aria-label="Mesh Things" className="landing-logo">
          <MeshThingsLogo className="w-full" />
        </Link>
        <div className="flex items-center gap-2 sm:gap-4">
          <LanguageSwitcher textClass="landing-control" />
          <ThemeToggleButton iconClass="landing-control" />
        </div>
      </div>
    </header>
  );
}
