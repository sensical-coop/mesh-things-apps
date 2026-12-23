import { lazyRouteComponent } from "@tanstack/react-router";
import { guardedPage } from "@/features/auth/guarded-page";
import { isOperator } from "@/features/auth/principal";
import { routes } from "@/router";

const ArchivePage = lazyRouteComponent(() => import("./page"), "ArchivePage");

export const archivePage = {
  path: routes.consoleChild.archive,
  component: guardedPage(isOperator, ArchivePage),
};
