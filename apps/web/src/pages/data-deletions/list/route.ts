import { guardedPage } from "@/features/auth/guarded-page";
import { canSeeDataDeletions } from "@/features/data-deletion/model";
import { routes } from "@/router";
import { lazyRouteComponent } from "@tanstack/react-router";

const DataDeletionsPage = lazyRouteComponent(() => import("./page"), "DataDeletionsPage");

export const dataDeletionListPage = {
  path: routes.consoleChild.dataDeletions,
  component: guardedPage(canSeeDataDeletions, DataDeletionsPage),
};
