import { lazyRouteComponent } from "@tanstack/react-router";
import { createElement } from "react";
import { NotFound } from "@/components/not-found";
import { guardedPage } from "@/features/auth/guarded-page";
import { canDecideOperatorRequests } from "@/features/operator-request/model";
import { requireUuid } from "@/lib/not-found";
import { routes } from "@/router";

const OperatorRequestPage = lazyRouteComponent(() => import("./page"), "OperatorRequestPage");

export const operatorRequestDetailPage = {
  path: routes.consoleChild.operatorRequest,
  component: guardedPage(canDecideOperatorRequests, OperatorRequestPage),
  beforeLoad: ({ params }: { params: { requestId: string } }) => requireUuid(params.requestId),
  notFoundComponent: () => createElement(NotFound, { kind: "operatorRequest" }),
};
