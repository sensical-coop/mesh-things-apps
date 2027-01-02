import { cx } from "@mtt/ui/utils";
import { Link } from "@tanstack/react-router";
import type { ReactElement } from "react";
import { routes } from "@/router";
import { BRAND_NAME } from "../brand";
import { useConsoleNav } from "../use-console-nav";
import { ConsoleBrand } from "./console-brand";
import { ConsoleNav } from "./console-nav";
import { ConsolePrefs } from "./console-prefs";
import { SidebarLabel } from "./sidebar-label";

export type ConsoleRailProps = {
  collapsed: boolean;
  /** Closes the mobile sheet; links and menus call it on navigation. */
  onNavigate?: () => void;
  /** Width and frame, which the desktop sidebar and the mobile sheet set differently. */
  className: string;
};

export function ConsoleRail({ collapsed, onNavigate, className }: ConsoleRailProps): ReactElement {
  const sections = useConsoleNav();

  return (
    <aside
      data-collapsed={collapsed ? "true" : "false"}
      className={cx(
        "group/sidebar relative flex h-full shrink-0 flex-col gap-3 bg-rail text-foreground-icon-secondary",
        "duration-300 ease-morph motion-safe:transition-width",
        className,
      )}
    >
      <Link
        to={routes.console}
        activeOptions={{ exact: true }}
        onClick={onNavigate}
        aria-label={BRAND_NAME}
        className="-mx-1 flex items-center gap-2 rounded-2lg p-1 outline-hidden group-data-[collapsed=true]/sidebar:justify-center group-data-[collapsed=true]/sidebar:gap-0 focus-visible:ring-2 focus-visible:ring-border-focus-ring"
      >
        <img src="/brand/mesh-things-icon.svg" alt="" width={32} height={32} className="size-8 shrink-0 rounded-sm" />
        <SidebarLabel>
          <ConsoleBrand />
        </SidebarLabel>
      </Link>

      <div className="-mx-1 min-h-0 flex-1 scrollbar-none overflow-y-auto px-1">
        <ConsoleNav sections={sections} collapsed={collapsed} onNavigate={onNavigate} />
      </div>

      <div className="flex shrink-0 flex-col gap-3 group-data-[collapsed=true]/sidebar:items-center">
        <ConsolePrefs onNavigate={onNavigate} />
      </div>
    </aside>
  );
}
