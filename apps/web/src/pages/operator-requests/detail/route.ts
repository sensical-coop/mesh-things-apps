import { lazyRouteComponent } from "@tanstack/react-router";
import { createElement } from "react";
import { NotFound } from "@/components/not-found";
import { guardedPage } from "@/features/auth/guarded-page";
import { CONSOLE_PAGES } from "@/features/console/pages";
import { requireUuid } from "@/lib/not-found";
import { consolePath, routes } from "@/router";

const OperatorRequestPage = lazyRouteComponent(() => import("./page"), "OperatorRequestPage");

export const operatorRequestDetailPage = {
  path: consolePath(routes.operatorRequest),
  component: guardedPage(CONSOLE_PAGES.operatorRequests.allow, OperatorRequestPage),
  beforeLoad: ({ params }: { params: { requestId: string } }) => requireUuid(params.requestId),
  notFoundComponent: () => createElement(NotFound, { kind: "operatorRequest" }),
};
