import { BrandMark } from "@mtt/features/brand/ui/brand-mark";
import { cx } from "@mtt/ui/utils";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@mtt/ui/vendor/shadcn/breadcrumb";
import { RiSideBarLine } from "@remixicon/react";
import { Link, useRouterState } from "@tanstack/react-router";
import { Fragment } from "react";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import type { BreadcrumbRecord } from "@/hooks/use-breadcrumb-label";
import { isOnPage, useConsoleNav } from "@/hooks/use-console-nav";
import { routes } from "@/router";

export type ConsoleBreadcrumbsProps = {
  /** The record a detail page shows, set by `useBreadcrumbLabel`. */
  record?: BreadcrumbRecord;
  /** Opens the navigation sheet; the button only shows below `md`. */
  onOpenNav: () => void;
};

/** The bar atop the console card: brand / section (or the record's own trail) / record. Below `md`, the menu button and the last crumb. */
export function ConsoleBreadcrumbs({ record, onOpenNav }: ConsoleBreadcrumbsProps): ReactElement {
  const { formatMessage } = useIntl();
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const pages = [
    ...useConsoleNav().flatMap((section) => section.items),
    { to: routes.profile, title: formatMessage({ id: "console.header.profile", defaultMessage: "Profile" }) },
  ];
  const section = pages.find((page) => isOnPage(page.to, pathname));
  const own = record?.path === pathname ? record : undefined;
  const current = { to: pathname, label: own?.label ?? "…" };
  const crumbs = own?.trail
    ? [...own.trail, current]
    : section
      ? [{ to: section.to, label: section.title }, ...(pathname === section.to ? [] : [current])]
      : [];

  return (
    <header className="sticky top-0 z-sticky box-content flex h-14 shrink-0 items-center gap-2 bg-background-full pt-safe-top md:h-12 md:gap-3 md:pt-0">
      <button
        type="button"
        aria-label={formatMessage({ id: "console.nav.open", defaultMessage: "Open navigation" })}
        onClick={onOpenNav}
        className="-ms-2.5 flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-full text-foreground-icon-secondary outline-hidden hover:bg-background-primary-hover focus-visible:ring-2 focus-visible:ring-border-focus-ring md:hidden"
      >
        <RiSideBarLine aria-hidden className="size-5" />
      </button>
      <Breadcrumb className="min-w-0 flex-1 basis-0">
        <BreadcrumbList className="flex-nowrap gap-1.5 overflow-hidden md:gap-2">
          <BreadcrumbItem className="hidden shrink-0 md:inline-flex">
            <Link
              to={routes.console}
              activeOptions={{ exact: true }}
              aria-label="Mesh Things"
              className="-ms-0.5 flex items-center rounded-md px-0.5 py-1 outline-hidden hover:bg-background-primary-hover focus-visible:ring-2 focus-visible:ring-border-focus-ring"
            >
              <BrandMark className="h-3" />
            </Link>
          </BreadcrumbItem>
          {crumbs.map((crumb, index) => {
            const last = index === crumbs.length - 1;
            return (
              <Fragment key={crumb.to}>
                <BreadcrumbSeparator className="hidden text-text-tertiary md:inline-flex">/</BreadcrumbSeparator>
                {/* Section names are short, so only record names give way. */}
                <BreadcrumbItem
                  className={cx(
                    "min-w-0",
                    pages.some((page) => page.to === crumb.to) ? "shrink-0" : "shrink",
                    !last && "hidden md:inline-flex",
                  )}
                >
                  {last ? (
                    <BreadcrumbPage className="min-w-0 truncate text-body-medium text-text-primary">
                      {crumb.label}
                    </BreadcrumbPage>
                  ) : (
                    <Link
                      to={crumb.to}
                      className="min-w-0 truncate rounded-md text-body-regular text-text-secondary outline-hidden hover:text-text-primary focus-visible:ring-2 focus-visible:ring-border-focus-ring"
                    >
                      {crumb.label}
                    </Link>
                  )}
                </BreadcrumbItem>
              </Fragment>
            );
          })}
        </BreadcrumbList>
      </Breadcrumb>
      <span className="shrink-0 md:hidden">
        <BrandMark className="h-3" />
      </span>
    </header>
  );
}
