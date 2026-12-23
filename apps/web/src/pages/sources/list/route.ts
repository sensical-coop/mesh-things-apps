import { lazyRouteComponent } from "@tanstack/react-router";
import { guardedPage } from "@/features/auth/guarded-page";
import { isOperator } from "@/features/auth/principal";
import { routes } from "@/router";

const SourcesPage = lazyRouteComponent(() => import("./page"), "SourcesPage");

export const sourceListPage = {
  path: routes.consoleChild.sources,
  component: guardedPage(isOperator, SourcesPage),
};
