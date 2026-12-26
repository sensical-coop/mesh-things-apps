import { Link, useRouterState } from "@tanstack/react-router";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { IconTooltip } from "@/components/icon-tooltip";
import { NavCount } from "@/components/nav-count";
import { SidebarLabel } from "@/components/sidebar-label";
import { isOnPage } from "@/hooks/use-console-nav";
import type { ConsoleNavSection } from "@/hooks/use-console-nav";
import { routes } from "@/router";

export type ConsoleNavProps = {
  sections: Array<ConsoleNavSection>;
  collapsed: boolean;
  onNavigate?: () => void;
};

/** The rail's page links: a caption per section, an icon and a title per page. */
export function ConsoleNav({ sections, collapsed, onNavigate }: ConsoleNavProps): ReactElement {
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const { formatMessage } = useIntl();

  return (
    <nav
      aria-label={formatMessage({ id: "console.nav.primaryLabel", defaultMessage: "Primary" })}
      className="flex w-full flex-col gap-1 group-data-[collapsed=true]/sidebar:items-center"
    >
      {sections.map((section) => (
        <div
          key={section.label ?? "unlabelled"}
          className="flex w-full flex-col gap-1 group-data-[collapsed=true]/sidebar:items-center"
        >
          {section.label && !collapsed ? (
            <p className="ps-2.5 pe-2 pt-3 text-caption-1-medium text-text-secondary">{section.label}</p>
          ) : null}
          {section.label && collapsed ? <hr className="my-1.5 w-6 border-separator-border" /> : null}
          {section.items.map((item) => {
            const active = isOnPage(item.to, pathname);
            const Icon = item.icon;
            return (
              <IconTooltip key={item.to} label={collapsed ? item.title : undefined} side="right">
                <Link
                  to={item.to}
                  // The router marks a link current on any page under it, and every page is under the home.
                  activeOptions={{ exact: item.to === routes.console }}
                  aria-current={active ? "page" : undefined}
                  onClick={onNavigate}
                  className={
                    "group/nav relative flex w-full items-center gap-2 rounded-2lg p-2 outline-hidden " +
                    "duration-300 ease-morph motion-safe:transition-[width,background-color] " +
                    "focus-visible:ring-2 focus-visible:ring-border-focus-ring " +
                    "not-aria-[current=page]:hover:bg-background-primary-hover aria-[current=page]:bg-background-tertiary-default " +
                    "group-data-[collapsed=true]/sidebar:size-9 group-data-[collapsed=true]/sidebar:justify-center group-data-[collapsed=true]/sidebar:gap-0 group-data-[collapsed=true]/sidebar:p-0"
                  }
                >
                  <Icon
                    aria-hidden
                    className="size-4 shrink-0 text-foreground-icon-secondary group-aria-[current=page]/nav:text-foreground-icon-primary"
                  />
                  <SidebarLabel className="flex-1 justify-between gap-2">
                    <span className="text-body-medium whitespace-nowrap text-text-secondary group-aria-[current=page]/nav:text-text-primary">
                      {item.title}
                    </span>
                    {item.count && item.countLabel ? <NavCount count={item.count} label={item.countLabel} /> : null}
                  </SidebarLabel>
                  {collapsed && item.count ? (
                    <span aria-hidden className="absolute inset-e-1 top-1 size-1.5 rounded-full bg-accent-500" />
                  ) : null}
                </Link>
              </IconTooltip>
            );
          })}
        </div>
      ))}
    </nav>
  );
}
