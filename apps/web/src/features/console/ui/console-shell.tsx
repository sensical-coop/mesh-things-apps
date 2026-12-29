import { useSoundLevel } from "@mtt/ui/hooks/use-sound-level";
import { Button } from "@mtt/ui/vendor/boardui/base/buttons/button";
import { Sheet, SheetContent, SheetTitle } from "@mtt/ui/vendor/shadcn/sheet";
import { RiCloudOffLine, RiRefreshLine } from "@remixicon/react";
import { Navigate, Outlet } from "@tanstack/react-router";
import { useState } from "react";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { PageNotice } from "@/components/page-notice";
import { SkeletonBlock } from "@/components/skeleton-block";
import { SkeletonText } from "@/components/skeleton-text";
import { useSession } from "@/features/auth/queries";
import { TermsBanner } from "@/features/mesh/ui/terms-banner";
import { PlanBanner } from "@/features/plan/ui/plan-banner";
import { Footer } from "@/footer";
import { readApiError } from "@/lib/api-errors";
import { routes } from "@/router";
import { NewsContext } from "../news";
import type { News } from "../news";
import { BreadcrumbLabelContext } from "../use-breadcrumb-label";
import type { BreadcrumbRecord } from "../use-breadcrumb-label";
import { ConsoleAlerts } from "./console-alerts";
import { ConsoleBreadcrumbs } from "./console-breadcrumbs";
import { ConsoleRail } from "./console-rail";
import { ConsoleSidebar } from "./console-sidebar";

export function ConsoleShell(): ReactElement {
  const { formatMessage } = useIntl();
  const { me, state } = useSession();
  const [navOpen, setNavOpen] = useState(false);
  const [record, setRecord] = useState<BreadcrumbRecord>();
  const [news, setNews] = useState<News>({});
  const sound = useSoundLevel();

  if (me.error) {
    // Only a refused session signs the visitor out; a 429, a 5xx or the network going away does not.
    const status = readApiError(me.error).status;
    if (status === 401 || status === 403) {
      return <Navigate to={routes.login} />;
    }
    return (
      <main data-console-shell className="flex min-h-svh items-center bg-background-full px-4 sm:px-6">
        {/* No link back: every console page needs the session that didn't load. */}
        <PageNotice
          mark={<RiCloudOffLine aria-hidden className="size-6" />}
          title={formatMessage({ id: "console.unreachable.title", defaultMessage: "The console couldn't load" })}
          description={formatMessage({
            id: "console.unreachable.description",
            defaultMessage: "Check your connection and try again. The server may be restarting.",
          })}
        >
          <Button size="xs" variant="primary" leadingIcon={RiRefreshLine} onClick={() => void me.refetch()}>
            {formatMessage({ id: "common.loadError.retry", defaultMessage: "Try again" })}
          </Button>
        </PageNotice>
      </main>
    );
  }
  // Until the session is known the console shows its frame and none of its pages.
  if (state === "unverified") {
    return <Navigate to={routes.verifyPending} />;
  }

  // `data-console-shell` switches the console theme in styles.css (Figtree, Fresh greys, the rail).
  return (
    <div
      data-console-shell
      className="flex min-h-svh min-w-0 bg-background-full md:h-svh md:overflow-hidden md:bg-rail md:pt-safe-top md:pb-safe-bottom"
    >
      <a
        href="#main-content"
        className="sr-only z-toast rounded-full bg-background-primary-default px-3 py-1.5 text-body-medium text-text-primary focus:not-sr-only focus:fixed focus:inset-s-3 focus:top-3"
      >
        {formatMessage({ id: "console.nav.skipToContent", defaultMessage: "Skip to content" })}
      </a>
      {me.isPending || sound === "off" ? null : <ConsoleAlerts setNews={setNews} />}
      <NewsContext value={news}>
        <div className="hidden md:block">
          <ConsoleSidebar />
        </div>
        <Sheet open={navOpen} onOpenChange={setNavOpen}>
          <SheetContent>
            <SheetTitle className="sr-only">
              {formatMessage({ id: "console.nav.label", defaultMessage: "Navigation" })}
            </SheetTitle>
            <ConsoleRail
              collapsed={false}
              onNavigate={() => setNavOpen(false)}
              className="oa-squircle w-full border border-separator-border p-3"
            />
          </SheetContent>
        </Sheet>
      </NewsContext>
      {/* The card scrolls on md+; one column sets the width of breadcrumb, page and footer alike. */}
      <div className="flex min-w-0 flex-1 flex-col bg-background-full md:my-2 md:ms-1 md:me-2 md:overflow-hidden md:rounded-xl md:border md:border-separator-border">
        <div
          id="console-scroll"
          data-page
          className="flex min-h-0 min-w-0 flex-1 flex-col [--page-gutter:--spacing(4)] md:overflow-y-auto md:[--page-gutter:--spacing(6)]"
        >
          {/* `page` container: the rail takes 64 or 256 px, so pages lay out by this column's width, not the window's. */}
          <div className="@container/page mx-auto flex w-full max-w-360 flex-1 flex-col px-(--page-gutter)">
            <ConsoleBreadcrumbs record={record} pending={me.isPending} onOpenNav={() => setNavOpen(true)} />
            <main
              id="main-content"
              tabIndex={-1}
              aria-busy={me.isPending}
              className="min-w-0 pt-2 pb-16 outline-hidden sm:pb-24"
            >
              {me.isPending ? (
                <div className="flex flex-col gap-6" aria-hidden>
                  <div className="text-title-2-semibold">
                    <SkeletonText className="w-48" />
                  </div>
                  <SkeletonBlock className="h-96" />
                </div>
              ) : (
                <BreadcrumbLabelContext value={setRecord}>
                  <TermsBanner />
                  <PlanBanner />
                  <Outlet />
                </BreadcrumbLabelContext>
              )}
            </main>
            {me.isPending ? null : <Footer />}
          </div>
        </div>
      </div>
    </div>
  );
}
