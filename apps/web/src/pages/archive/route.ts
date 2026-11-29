import { createElement } from "react";
import { RequireRole } from "@/features/auth/ui/require-role";
import { canManageSources } from "@mtt/domain/authz/authz";
import { principalOf } from "@/features/auth/principal";
import { routes } from "@/router";
import { ArchivePage } from "./page";

export const archivePage = {
  path: routes.consoleChild.archive,
  component: () => createElement(RequireRole, { allow: (me) => canManageSources(principalOf(me)), children: createElement(ArchivePage) }),
};
