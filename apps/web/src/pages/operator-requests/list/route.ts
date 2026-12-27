import { lazyRouteComponent } from "@tanstack/react-router";
import { guardedPage } from "@/features/auth/guarded-page";
import { canDecideOperatorRequests } from "@/features/auth/principal";
import { consolePath, routes } from "@/router";

const OperatorRequestsPage = lazyRouteComponent(() => import("./page"), "OperatorRequestsPage");

export const operatorRequestListPage = {
  path: consolePath(routes.operatorRequests),
  component: guardedPage(canDecideOperatorRequests, OperatorRequestsPage),
};
