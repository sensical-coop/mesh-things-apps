import { createElement } from "react";
import { RequireRole } from "@/features/auth/ui/require-role";
import { canManageSources } from "@/features/source/model";
import { routes } from "@/router";
import { ArchivePage } from "./page";

export const archivePage = {
  path: routes.consoleChild.archive,
  component: () => createElement(RequireRole, { allow: canManageSources, children: createElement(ArchivePage) }),
};
