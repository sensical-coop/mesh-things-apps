import { lazyRouteComponent } from "@tanstack/react-router";
import { guardedPage } from "@/features/auth/guarded-page";
import { CONSOLE_PAGES } from "@/features/console/pages";
import { consolePath, routes } from "@/router";

const DataDeletionsPage = lazyRouteComponent(() => import("./page"), "DataDeletionsPage");

export const dataDeletionListPage = {
  path: consolePath(routes.dataDeletions),
  component: guardedPage(CONSOLE_PAGES.dataDeletions.allow, DataDeletionsPage),
};
