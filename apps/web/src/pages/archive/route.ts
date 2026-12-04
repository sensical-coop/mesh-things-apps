import { guardedPage } from "@/features/auth/guarded-page";
import { canManageSources } from "@mtt/domain/authz/authz";
import { principalOf } from "@/features/auth/principal";
import { routes } from "@/router";
import { lazyRouteComponent } from "@tanstack/react-router";

const ArchivePage = lazyRouteComponent(() => import("./page"), "ArchivePage");

export const archivePage = {
  path: routes.consoleChild.archive,
  component: guardedPage((me) => canManageSources(principalOf(me)), ArchivePage),
};
