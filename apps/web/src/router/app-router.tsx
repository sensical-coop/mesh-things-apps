import { cx } from "@mtt/ui/utils";
import { Spinner } from "@mtt/ui/vendor/shadcn/spinner";
import { createRootRoute, createRoute, createRouter, Outlet } from "@tanstack/react-router";
import type { RouterHistory } from "@tanstack/react-router";
import { NuqsAdapter } from "nuqs/adapters/tanstack-router";
import type { ReactNode } from "react";
import { NotFound } from "@/components/not-found";
import { RouteError } from "@/components/route-error";
import { Shell } from "@/layout";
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
    <main className={cx(pageWidth, "py-24")}>
      <NotFound kind="site" />
    </main>
  ),
});

const landingRoute = createRoute({
  getParentRoute: () => rootRoute,
  ...landingHomePage,
});

const loginRoute = createRoute({
  getParentRoute: () => rootRoute,
  ...authLoginPage,
});

const signupRoute = createRoute({
  getParentRoute: () => rootRoute,
  ...authSignupPage,
});

const forgotPasswordRoute = createRoute({
  getParentRoute: () => rootRoute,
  ...authForgotPasswordPage,
});

const resetPasswordRoute = createRoute({
  getParentRoute: () => rootRoute,
  ...authResetPasswordPage,
});

const verifyPendingRoute = createRoute({
  getParentRoute: () => rootRoute,
  ...authVerifyPendingPage,
});

const verifyEmailRoute = createRoute({
  getParentRoute: () => rootRoute,
  ...authVerifyEmailPage,
});

const termsRoute = createRoute({
  getParentRoute: () => rootRoute,
  ...legalTermsPage,
});

const dpaRoute = createRoute({
  getParentRoute: () => rootRoute,
  ...legalDpaPage,
});

const consoleRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: routes.console,
  component: Shell,
  // Unknown console paths render inside the Shell's outlet, chrome and all.
  notFoundComponent: () => <NotFound />,
});

const consoleIndexRoute = createRoute({
  getParentRoute: () => consoleRoute,
  ...overviewPage,
});

const meshesRoute = createRoute({
  getParentRoute: () => consoleRoute,
  ...meshListPage,
});

const meshDetailRoute = createRoute({
  getParentRoute: () => consoleRoute,
  ...meshDetailPage,
});

const devicesRoute = createRoute({
  getParentRoute: () => consoleRoute,
  ...deviceListPage,
});

const deviceDetailRoute = createRoute({
  getParentRoute: () => consoleRoute,
  ...deviceDetailPage,
});

const alarmsRoute = createRoute({
  getParentRoute: () => consoleRoute,
  ...alarmListPage,
});

const blueprintsRoute = createRoute({
  getParentRoute: () => consoleRoute,
  ...blueprintListPage,
});

const blueprintRoute = createRoute({
  getParentRoute: () => consoleRoute,
  ...blueprintDetailPage,
});

const sourcesRoute = createRoute({
  getParentRoute: () => consoleRoute,
  ...sourceListPage,
});

const sinksRoute = createRoute({
  getParentRoute: () => consoleRoute,
  ...sinkListPage,
});

const archiveRoute = createRoute({
  getParentRoute: () => consoleRoute,
  ...archivePage,
});

const csvDownloadsRoute = createRoute({
  getParentRoute: () => consoleRoute,
  ...csvDownloadsPage,
});

const operatorRequestsRoute = createRoute({
  getParentRoute: () => consoleRoute,
  ...operatorRequestListPage,
});

const operatorRequestRoute = createRoute({
  getParentRoute: () => consoleRoute,
  ...operatorRequestDetailPage,
});

const planRequestsRoute = createRoute({
  getParentRoute: () => consoleRoute,
  ...planRequestListPage,
});

const dataDeletionsRoute = createRoute({
  getParentRoute: () => consoleRoute,
  ...dataDeletionListPage,
});

const profileRoute = createRoute({
  getParentRoute: () => consoleRoute,
  ...profilePage,
});

const routeTree = rootRoute.addChildren([
  landingRoute,
  loginRoute,
  signupRoute,
  forgotPasswordRoute,
  resetPasswordRoute,
  verifyPendingRoute,
  verifyEmailRoute,
  termsRoute,
  dpaRoute,
  consoleRoute.addChildren([
    consoleIndexRoute,
    meshesRoute,
    meshDetailRoute,
    devicesRoute,
    deviceDetailRoute,
    alarmsRoute,
    blueprintsRoute,
    blueprintRoute,
    sourcesRoute,
    sinksRoute,
    archiveRoute,
    csvDownloadsRoute,
    operatorRequestsRoute,
    operatorRequestRoute,
    planRequestsRoute,
    dataDeletionsRoute,
    profileRoute,
  ]),
]);

/** The app's router; tests pass a memory history. */
export function createAppRouter(history?: RouterHistory) {
  const appRouter = createRouter({
    routeTree,
    history,
    // On md+ the console scrolls inside its card, not the window.
    scrollToTopSelectors: ["#console-scroll"],
    // Back returns to where a list was left.
    scrollRestoration: true,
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
  appRouter.subscribe("onBeforeNavigate", markNavigation);
  appRouter.subscribe("onRendered", focusPage);
  return appRouter;
}

export const router = createAppRouter();

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}
