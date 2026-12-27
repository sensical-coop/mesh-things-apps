import { lazyRouteComponent } from "@tanstack/react-router";
import { guardedPage } from "@/features/auth/guarded-page";
import { CONSOLE_PAGES } from "@/features/console/pages";
import { consolePath, routes } from "@/router";

const ArchivePage = lazyRouteComponent(() => import("./page"), "ArchivePage");

export const archivePage = {
  path: consolePath(routes.archive),
  component: guardedPage(CONSOLE_PAGES.archive.allow, ArchivePage),
};
