import { BrandMark } from "@mtt/features/brand/ui/brand-mark";
import { RiSideBarLine } from "@remixicon/react";
import { useRouterState } from "@tanstack/react-router";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { AttentionBell } from "@/features/attention/ui/attention-bell";
import { HeaderPlan } from "@/features/plan/ui/header-plan";
import { routes } from "@/router";
import { CONSOLE_PAGES } from "../pages";
import type { BreadcrumbRecord, Crumb } from "../use-breadcrumb-label";
import { isOnPage, useConsoleNav } from "../use-console-nav";
import { BreadcrumbTrail } from "./breadcrumb-trail";
import { ConsoleProfileMenu } from "./console-profile-menu";

export type ConsoleBreadcrumbsProps = {
  /** The record a detail page shows, set by `useBreadcrumbLabel`. */
  record?: BreadcrumbRecord;
  /** No page is mounted yet to name its record. */
  pending: boolean;
  /** Opens the navigation sheet; the button only shows below `md`. */
  onOpenNav: () => void;
};

export function ConsoleBreadcrumbs({ record, pending, onOpenNav }: ConsoleBreadcrumbsProps): ReactElement {
  const { formatMessage } = useIntl();
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const pages = [
    ...useConsoleNav().flatMap((section) => section.items),
    { to: CONSOLE_PAGES.profile.to, title: formatMessage(CONSOLE_PAGES.profile.title) },
  ];
  const section = pages.find((page) => isOnPage(page.to, pathname));
  const own = record?.path === pathname ? record : undefined;
  // No record at all is a page that names none, such as "not found": nothing is loading there.
  const current: Crumb = { to: pathname, label: own ? own.label : pending ? undefined : "…" };
  const crumbs: Array<Crumb> = own?.trail
    ? [...own.trail, current]
    : section
      ? [{ to: section.to, label: section.title }, ...(pathname === section.to ? [] : [current])]
      : [];

  return (
    <header
      data-page-header
      className="sticky top-0 z-sticky box-content flex h-14 shrink-0 items-center gap-2 bg-background-full pt-safe-top md:h-12 md:gap-3 md:pt-0"
    >
      <button
        type="button"
        aria-label={formatMessage({ id: "console.nav.open", defaultMessage: "Open navigation" })}
        onClick={onOpenNav}
        className="-ms-3 flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-full text-foreground-icon-secondary outline-hidden hover:bg-background-primary-hover focus-visible:ring-2 focus-visible:ring-border-focus-ring md:hidden"
      >
        <RiSideBarLine aria-hidden className="size-5" />
      </button>
      <BreadcrumbTrail
        crumbs={[{ to: routes.console, label: "Mesh Things" }, ...crumbs]}
        // As tall as the crumbs' capitals, so both share a baseline.
        rootMark={<BrandMark className="h-2.5" />}
      />
      <div className="flex shrink-0 items-center">
        <HeaderPlan />
        {pending ? null : (
          <>
            <AttentionBell />
            <ConsoleProfileMenu />
          </>
        )}
      </div>
    </header>
  );
}
