import { createElement } from "react";
import { RequireRole } from "@/features/auth/ui/require-role";
import { canSeeDataDeletions } from "@/features/data-deletion/model";
import { routes } from "@/router";
import { lazyRouteComponent } from "@tanstack/react-router";

const DataDeletionsPage = lazyRouteComponent(() => import("./page"), "DataDeletionsPage");

export const dataDeletionListPage = {
  path: routes.consoleChild.dataDeletions,
  component: () => createElement(RequireRole, { allow: canSeeDataDeletions, children: createElement(DataDeletionsPage) }),
};
