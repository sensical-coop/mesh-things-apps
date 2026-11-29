import { createElement } from "react";
import { RequireRole } from "@/features/auth/ui/require-role";
import { canDecideOperatorRequests } from "@/features/operator-request/model";
import { routes } from "@/router";
import { OperatorRequestsPage } from "./page";

export const operatorRequestListPage = {
  path: routes.consoleChild.operatorRequests,
  component: () => createElement(RequireRole, { allow: canDecideOperatorRequests, children: createElement(OperatorRequestsPage) }),
};
