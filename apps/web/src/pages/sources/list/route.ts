import { createElement } from "react";
import { RequireRole } from "@/features/auth/ui/require-role";
import { canManageSources } from "@/features/source/model";
import { routes } from "@/router";
import { SourcesPage } from "./page";

export const sourceListPage = {
  path: routes.consoleChild.sources,
  component: () => createElement(RequireRole, { allow: canManageSources, children: createElement(SourcesPage) }),
};
