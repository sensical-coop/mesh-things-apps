import { createElement } from "react";
import { RequireRole } from "@/features/auth/ui/require-role";
import { canManageSources } from "@mtt/domain/authz/authz";
import { principalOf } from "@/features/auth/principal";
import { routes } from "@/router";
import { lazyRouteComponent } from "@tanstack/react-router";

const SourcesPage = lazyRouteComponent(() => import("./page"), "SourcesPage");

export const sourceListPage = {
  path: routes.consoleChild.sources,
  component: () => createElement(RequireRole, { allow: (me) => canManageSources(principalOf(me)), children: createElement(SourcesPage) }),
};
