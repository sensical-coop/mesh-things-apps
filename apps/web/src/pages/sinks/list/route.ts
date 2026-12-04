import { guardedPage } from "@/features/auth/guarded-page";
import { isOperator } from "@/features/auth/principal";
import { routes } from "@/router";
import { lazyRouteComponent } from "@tanstack/react-router";

const SinksPage = lazyRouteComponent(() => import("./page"), "SinksPage");

export const sinkListPage = {
  path: routes.consoleChild.sinks,
  component: guardedPage(isOperator, SinksPage),
};
