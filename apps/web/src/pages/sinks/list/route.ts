import { lazyRouteComponent } from "@tanstack/react-router";
import { guardedPage } from "@/features/auth/guarded-page";
import { CONSOLE_PAGES } from "@/features/console/pages";
import { consolePath, routes } from "@/router";

const SinksPage = lazyRouteComponent(() => import("./page"), "SinksPage");

export const sinkListPage = {
  path: consolePath(routes.sinks),
  component: guardedPage(CONSOLE_PAGES.sinks.allow, SinksPage),
};
