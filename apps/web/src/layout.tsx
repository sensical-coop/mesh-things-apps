import { isOwnerSession } from "@/features/auth/session";
import { Sheet, SheetContent, SheetTitle } from "@mtt/ui/components/ui/sheet";
import { TooltipProvider } from "@mtt/ui/components/ui/tooltip";
import { useLocale } from "@mtt/ui/hooks/use-locale";
import { type Locale } from "@mtt/ui/lib/locale";
import { cx } from "@mtt/ui/utils";
import { type QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { type AnyRouter, Navigate, Outlet, RouterProvider } from "@tanstack/react-router";
import { type ReactElement, Suspense, useState } from "react";
import { useIntl } from "react-intl";
import { z } from "zod";
import { en, es } from "zod/locales";
import { Footer } from "@/footer";
import { pageWidth } from "@/lib/site";
import { LocaleProvider } from "@/components/locale-provider";
import { useMeQuery } from "@/features/auth/queries";
import { TermsBanner } from "@/features/mesh/ui/terms-banner";
import { routes } from "@/router";
import { ConsoleBreadcrumbs } from "@/components/console-breadcrumbs";
import { ConsoleSidebar } from "@/components/console-sidebar";
import { RouteError } from "@/components/route-error";
import { BreadcrumbLabelContext, type BreadcrumbRecord } from "@/hooks/use-breadcrumb-label";
import { readApiError } from "@/lib/api-errors";

const ZOD_LOCALE_PACKS: Record<Locale, typeof en> = { en, es };

/** The whole app: cache, language, tooltips and the router. Tests render it too. */
export function Layout({ router, queryClient }: { router: AnyRouter; queryClient: QueryClient }): ReactElement {
  const [locale] = useLocale();
  z.config(ZOD_LOCALE_PACKS[locale]());
  return (
    <QueryClientProvider client={queryClient}>
      {/* Blank until the language's catalog arrives: on first load, and once after switching language. */}
      <Suspense fallback={null}>
        <LocaleProvider locale={locale}>
          <TooltipProvider>
            <RouterProvider router={router} />
          </TooltipProvider>
        </LocaleProvider>
      </Suspense>
    </QueryClientProvider>
  );
}

export function Shell(): ReactElement {
  const { formatMessage } = useIntl();
  const me = useMeQuery();
  const [navOpen, setNavOpen] = useState(false);
  const [record, setRecord] = useState<BreadcrumbRecord>();

  if (me.isPending) {
    return <div className="min-h-svh bg-background-full" />;
  }
  if (me.error) {
    // Only a refused session signs the visitor out; a 429, a 5xx or the network going away does not.
    const status = readApiError(me.error).status;
    if (status === 401 || status === 403) return <Navigate to={routes.login} />;
    return (
      <main className={cx(pageWidth, "py-24")}>
        <RouteError error={me.error} reset={() => void me.refetch()} />
      </main>
    );
  }
  if (!isOwnerSession(me)) {
    return <Navigate to={routes.verifyPending} />;
  }

  // `data-console-shell` switches the console theme in styles.css (Figtree, Fresh greys, the rail).
  return (
    <div data-console-shell className="flex min-h-svh min-w-0 bg-background-full md:h-svh md:overflow-hidden md:bg-rail">
      <a
        href="#main-content"
        className="sr-only z-toast rounded-full bg-background-primary-default px-3 py-1.5 text-body-medium text-text-primary focus:not-sr-only focus:fixed focus:start-3 focus:top-3"
      >
        {formatMessage({ id: "console.nav.skipToContent", defaultMessage: "Skip to content" })}
      </a>
      <div className="hidden md:block">
        <ConsoleSidebar />
      </div>
      <Sheet open={navOpen} onOpenChange={setNavOpen}>
        <SheetContent>
          <SheetTitle className="sr-only">
            {formatMessage({ id: "console.nav.label", defaultMessage: "Navigation" })}
          </SheetTitle>
          <ConsoleSidebar mobile onClose={() => setNavOpen(false)} />
        </SheetContent>
      </Sheet>
      {/* The card scrolls on md+; one column sets the width of breadcrumb, page and footer alike. */}
      <div
        id="console-scroll"
        className="flex min-w-0 flex-1 flex-col bg-background-full [--page-gutter:--spacing(4)] md:my-2 md:me-2 md:ms-1 md:overflow-y-auto md:rounded-xl md:border md:border-separator-border md:[--page-gutter:--spacing(6)]"
      >
        <div className="mx-auto flex w-full max-w-360 flex-1 flex-col px-(--page-gutter)">
          <ConsoleBreadcrumbs record={record} onOpenNav={() => setNavOpen(true)} />
          <main id="main-content" tabIndex={-1} className="min-w-0 pt-2 pb-16 outline-hidden sm:pb-24">
            <BreadcrumbLabelContext value={setRecord}>
              <TermsBanner />
              <Outlet />
            </BreadcrumbLabelContext>
          </main>
          <Footer />
        </div>
      </div>
    </div>
  );
}
