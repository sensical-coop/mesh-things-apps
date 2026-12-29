import { lazyRouteComponent } from "@tanstack/react-router";
import { guardedPage } from "@/features/auth/guarded-page";
import { CONSOLE_PAGES } from "@/features/console/pages";
import { consolePath, routes } from "@/router";

const PlanRequestsPage = lazyRouteComponent(() => import("./page"), "PlanRequestsPage");

export const planRequestListPage = {
  path: consolePath(routes.planRequests),
  component: guardedPage(CONSOLE_PAGES.planRequests.allow, PlanRequestsPage),
};
