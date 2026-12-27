import { lazyRouteComponent } from "@tanstack/react-router";
import { guardedPage } from "@/features/auth/guarded-page";
import { canDecidePlanRequests } from "@/features/auth/principal";
import { consolePath, routes } from "@/router";

const PlanRequestsPage = lazyRouteComponent(() => import("./page"), "PlanRequestsPage");

export const planRequestListPage = {
  path: consolePath(routes.planRequests),
  component: guardedPage(canDecidePlanRequests, PlanRequestsPage),
};
