import { lazyRouteComponent } from "@tanstack/react-router";
import { guardedPage } from "@/features/auth/guarded-page";
import { canDecidePlanRequests } from "@/features/plan/model";
import { routes } from "@/router";

const PlanRequestsPage = lazyRouteComponent(() => import("./page"), "PlanRequestsPage");

export const planRequestListPage = {
  path: routes.consoleChild.planRequests,
  component: guardedPage(canDecidePlanRequests, PlanRequestsPage),
};
