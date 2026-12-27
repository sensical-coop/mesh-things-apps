import { lazyRouteComponent } from "@tanstack/react-router";
import { guardedPage } from "@/features/auth/guarded-page";
import { CONSOLE_PAGES } from "@/features/console/pages";
import { consolePath, routes } from "@/router";

const SourcesPage = lazyRouteComponent(() => import("./page"), "SourcesPage");

export const sourceListPage = {
  path: consolePath(routes.sources),
  component: guardedPage(CONSOLE_PAGES.sources.allow, SourcesPage),
};
