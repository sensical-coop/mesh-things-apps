import { lazyRouteComponent } from "@tanstack/react-router";
import { guardedPage } from "@/features/auth/guarded-page";
import { canSeeDataDeletions } from "@/features/auth/principal";
import { consolePath, routes } from "@/router";

const DataDeletionsPage = lazyRouteComponent(() => import("./page"), "DataDeletionsPage");

export const dataDeletionListPage = {
  path: consolePath(routes.dataDeletions),
  component: guardedPage(canSeeDataDeletions, DataDeletionsPage),
};
