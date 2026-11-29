import { createElement } from "react";
import { RequireRole } from "@/features/auth/ui/require-role";
import { canManageSources } from "@mtt/domain/authz/authz";
import { principalOf } from "@/features/auth/principal";
import { routes } from "@/router";
import { SinksPage } from "./page";

export const sinkListPage = {
  path: routes.consoleChild.sinks,
  component: () => createElement(RequireRole, { allow: (me) => canManageSources(principalOf(me)), children: createElement(SinksPage) }),
};
