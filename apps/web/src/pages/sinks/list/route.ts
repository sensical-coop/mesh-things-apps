import { createElement } from "react";
import { RequireRole } from "@/features/auth/ui/require-role";
import { canManageSources } from "@/features/source/model";
import { routes } from "@/router";
import { SinksPage } from "./page";

export const sinkListPage = {
  path: routes.consoleChild.sinks,
  component: () => createElement(RequireRole, { allow: canManageSources, children: createElement(SinksPage) }),
};
