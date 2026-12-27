import { lazyRouteComponent } from "@tanstack/react-router";
import { guardedPage } from "@/features/auth/guarded-page";
import { CONSOLE_PAGES } from "@/features/console/pages";
import { consolePath, routes } from "@/router";

const OperatorRequestsPage = lazyRouteComponent(() => import("./page"), "OperatorRequestsPage");

export const operatorRequestListPage = {
  path: consolePath(routes.operatorRequests),
  component: guardedPage(CONSOLE_PAGES.operatorRequests.allow, OperatorRequestsPage),
};
