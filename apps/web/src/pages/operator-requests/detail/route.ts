import { createElement } from "react";
import { NotFound } from "@/components/not-found";
import { RequireRole } from "@/features/auth/ui/require-role";
import { canDecideOperatorRequests } from "@/features/operator-request/model";
import { requireUuid } from "@/lib/not-found";
import { routes } from "@/router";
import { lazyRouteComponent } from "@tanstack/react-router";

const OperatorRequestPage = lazyRouteComponent(() => import("./page"), "OperatorRequestPage");

export const operatorRequestDetailPage = {
  path: routes.consoleChild.operatorRequest,
  component: () => createElement(RequireRole, { allow: canDecideOperatorRequests, children: createElement(OperatorRequestPage) }),
  beforeLoad: ({ params }: { params: { requestId: string } }) => requireUuid(params.requestId),
  notFoundComponent: () => createElement(NotFound, { kind: "operatorRequest" }),
};
