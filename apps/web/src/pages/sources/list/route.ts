import { guardedPage } from "@/features/auth/guarded-page";
import { canManageSources } from "@mtt/domain/authz/authz";
import { principalOf } from "@/features/auth/principal";
import { routes } from "@/router";
import { lazyRouteComponent } from "@tanstack/react-router";

const SourcesPage = lazyRouteComponent(() => import("./page"), "SourcesPage");

export const sourceListPage = {
  path: routes.consoleChild.sources,
  component: guardedPage((me) => canManageSources(principalOf(me)), SourcesPage),
};
