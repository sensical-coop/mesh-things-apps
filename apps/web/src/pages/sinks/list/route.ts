import { lazyRouteComponent } from "@tanstack/react-router";
import { guardedPage } from "@/features/auth/guarded-page";
import { isOperator } from "@/features/auth/principal";
import { consolePath, routes } from "@/router";

const SinksPage = lazyRouteComponent(() => import("./page"), "SinksPage");

export const sinkListPage = {
  path: consolePath(routes.sinks),
  component: guardedPage(isOperator, SinksPage),
};
