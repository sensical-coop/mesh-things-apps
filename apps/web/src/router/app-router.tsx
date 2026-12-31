import { cx } from "@mtt/ui/utils";
import { Spinner } from "@mtt/ui/vendor/shadcn/spinner";
import {
  createRootRoute,
  createRoute,
  createRouter,
  lazyRouteComponent,
  Navigate,
  Outlet,
} from "@tanstack/react-router";
import type { RouterHistory } from "@tanstack/react-router";
import { NuqsAdapter } from "nuqs/adapters/tanstack-router";
import type { ReactElement, ReactNode } from "react";
import { NotFound } from "@/components/not-found";
import { RouteError } from "@/components/route-error";
import { focusPage, markNavigation, pageTransition } from "@/lib/page-transition";
import { pageWidth } from "@/lib/site";
import { alarmListPage } from "@/pages/alarms/list/route";
import { archivePage } from "@/pages/archive/route";
import { blueprintDetailPage } from "@/pages/blueprints/detail/route";
import { blueprintListPage } from "@/pages/blueprints/list/route";
import { csvDownloadsPage } from "@/pages/csv-downloads/route";
import { dataDeletionListPage } from "@/pages/data-deletions/list/route";
import { deviceDetailPage } from "@/pages/devices/detail/route";
import { deviceListPage } from "@/pages/devices/list/route";
import { legalDpaPage } from "@/pages/dpa/route";
import { authForgotPasswordPage } from "@/pages/forgot-password/route";
import { landingHomePage } from "@/pages/home/route";
import { authLoginPage } from "@/pages/login/route";
import { meshDetailPage } from "@/pages/meshes/detail/route";
import { meshListPage } from "@/pages/meshes/list/route";
import { operatorRequestDetailPage } from "@/pages/operator-requests/detail/route";
import { operatorRequestListPage } from "@/pages/operator-requests/list/route";
import { overviewPage } from "@/pages/overview/route";
import { planRequestListPage } from "@/pages/plan-requests/list/route";
import { profilePage } from "@/pages/profile/route";
import { authResetPasswordPage } from "@/pages/reset-password/route";
import { authSignupPage } from "@/pages/signup/route";
import { sinkListPage } from "@/pages/sinks/list/route";
import { sourceListPage } from "@/pages/sources/list/route";
import { legalTermsPage } from "@/pages/terms/route";
import { authVerifyEmailPage } from "@/pages/verify-email/route";
import { authVerifyPendingPage } from "@/pages/verify-pending/route";
import { routes } from "./router.ts";

const rootRoute = createRootRoute({
  component: Outlet,
  // An unknown path outside the console, whose own 404 sits inside its shell.
  notFoundComponent: () => (
    <main className={cx(pageWidth, "flex min-h-svh items-center")}>
      <NotFound kind="site" />
    </main>
  ),
});

/**
 * The console's chrome in its own chunk, fetched with the first console page (or when a console link is hovered):
 * public pages paint without the rail or the API client.
 */
const Shell = lazyRouteComponent(() => import("@/features/console/ui/console-shell"), "ConsoleShell");

const consoleRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: routes.console,
  component: Shell,
  // Unknown console paths render inside the Shell's outlet, chrome and all.
  notFoundComponent: () => <NotFound />,
});

// Declared apart from the tree: written inside `addChildren`, their types widen to `any`, and with them every link and param.
const publicRoutes = [
  createRoute({ getParentRoute: () => rootRoute, ...landingHomePage }),
  createRoute({ getParentRoute: () => rootRoute, ...authLoginPage }),
  createRoute({ getParentRoute: () => rootRoute, ...authSignupPage }),
  createRoute({ getParentRoute: () => rootRoute, ...authForgotPasswordPage }),
  createRoute({ getParentRoute: () => rootRoute, ...authResetPasswordPage }),
  createRoute({ getParentRoute: () => rootRoute, ...authVerifyPendingPage }),
  createRoute({ getParentRoute: () => rootRoute, ...authVerifyEmailPage }),
  createRoute({ getParentRoute: () => rootRoute, ...legalTermsPage }),
  createRoute({ getParentRoute: () => rootRoute, ...legalDpaPage }),
] as const;

const consoleRoutes = [
  createRoute({ getParentRoute: () => consoleRoute, ...overviewPage }),
  createRoute({ getParentRoute: () => consoleRoute, ...meshListPage }),
  createRoute({ getParentRoute: () => consoleRoute, ...meshDetailPage }),
  createRoute({ getParentRoute: () => consoleRoute, ...deviceListPage }),
  createRoute({ getParentRoute: () => consoleRoute, ...deviceDetailPage }),
  createRoute({ getParentRoute: () => consoleRoute, ...alarmListPage }),
  createRoute({ getParentRoute: () => consoleRoute, ...blueprintListPage }),
  createRoute({ getParentRoute: () => consoleRoute, ...blueprintDetailPage }),
  createRoute({ getParentRoute: () => consoleRoute, ...sourceListPage }),
  createRoute({ getParentRoute: () => consoleRoute, ...sinkListPage }),
  createRoute({ getParentRoute: () => consoleRoute, ...archivePage }),
  createRoute({ getParentRoute: () => consoleRoute, ...csvDownloadsPage }),
  createRoute({ getParentRoute: () => consoleRoute, ...operatorRequestListPage }),
  createRoute({ getParentRoute: () => consoleRoute, ...operatorRequestDetailPage }),
  createRoute({ getParentRoute: () => consoleRoute, ...planRequestListPage }),
  createRoute({ getParentRoute: () => consoleRoute, ...dataDeletionListPage }),
  createRoute({ getParentRoute: () => consoleRoute, ...profilePage }),
] as const;

/** Addresses the API's emails link to, whose content is a section of the profile or a list here. */
const emailedRoutes = [
  createRoute({ getParentRoute: () => consoleRoute, path: "plan", component: ToPlan }),
  createRoute({ getParentRoute: () => consoleRoute, path: "plan/request", component: ToPlan }),
  createRoute({ getParentRoute: () => consoleRoute, path: "plan-requests/$requestId", component: ToPlanRequests }),
] as const;

function ToPlan(): ReactElement {
  return <Navigate to={routes.profile} search={{ tab: "plan" }} replace />;
}

function ToPlanRequests(): ReactElement {
  return <Navigate to={routes.planRequests} replace />;
}

const routeTree = rootRoute.addChildren([
  ...publicRoutes,
  consoleRoute.addChildren([...consoleRoutes, ...emailedRoutes]),
]);

/** The app's router; tests pass a memory history. */
export function createAppRouter(history?: RouterHistory) {
  // Changing the language draws the same page again without loading anything. The router would then scroll to where
  // it last saved the window, or to the address's section, and not to where the reader is.
  let loaded = true;
  const appRouter = createRouter({
    routeTree,
    history,
    // On md+ the console scrolls inside its card, not the window.
    scrollToTopSelectors: ["#console-scroll"],
    scrollRestoration: () => loaded,
    defaultViewTransition: pageTransition,
    // Each page is its own chunk (`lazyRouteComponent` in its route.ts): hovering, focusing or
    // touching a link starts downloading it. Data stays with React Query, so nothing else preloads.
    defaultPreload: "intent",
    // Long enough that a pointer crossing a list does not fetch every row.
    defaultPreloadDelay: 100,
    // A page whose chunk is still downloading after `defaultPendingMs` (1 s) shows a spinner, not a blank outlet.
    defaultPendingComponent: () => <Spinner className="mx-auto my-24 block size-5 text-foreground-icon-tertiary" />,
    // A page that throws while rendering (bad data from a node, say) fails on its
    // own, inside the Shell, instead of taking the whole console down.
    defaultErrorComponent: RouteError,
    InnerWrap: function InnerWrap({ children }: { children: ReactNode }) {
      return <NuqsAdapter>{children}</NuqsAdapter>;
    },
  });
  appRouter.subscribe("onBeforeLoad", () => {
    loaded = true;
  });
  appRouter.subscribe("onRendered", () => {
    loaded = false;
  });
  appRouter.subscribe("onBeforeNavigate", markNavigation);
  appRouter.subscribe("onRendered", focusPage);
  return appRouter;
}

declare module "@tanstack/react-router" {
  interface Register {
    router: ReturnType<typeof createAppRouter>;
  }
}
