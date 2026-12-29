import { MeshThingsLogo } from "@mtt/features/brand/ui/mesh-things-logo";
import { LanguageSwitcher } from "@mtt/features/locale/ui/language-switcher";
import { Link } from "@tanstack/react-router";
import type { ReactElement } from "react";
import { routes } from "@/router";

export function AuthHeader(): ReactElement {
  return (
    <header className="absolute inset-x-0 top-0 z-10 h-16 w-full px-4 pt-safe-top sm:h-20 sm:px-6">
      <div className="mx-auto flex h-14 w-full max-w-full items-center justify-between px-0 sm:h-16 sm:max-w-4xl sm:px-4">
        <Link
          to={routes.home}
          aria-label="Mesh Things"
          className="shrink-0 rounded-full outline-hidden focus-visible:ring-2 focus-visible:ring-border-focus-ring"
        >
          <MeshThingsLogo className="w-32" />
        </Link>
        <LanguageSwitcher />
      </div>
    </header>
  );
}
