import { guardedPage } from "@/features/auth/guarded-page";
import { canDecideOperatorRequests } from "@/features/operator-request/model";
import { routes } from "@/router";
import { lazyRouteComponent } from "@tanstack/react-router";

const OperatorRequestsPage = lazyRouteComponent(() => import("./page"), "OperatorRequestsPage");

export const operatorRequestListPage = {
  path: routes.consoleChild.operatorRequests,
  component: guardedPage(canDecideOperatorRequests, OperatorRequestsPage),
};
