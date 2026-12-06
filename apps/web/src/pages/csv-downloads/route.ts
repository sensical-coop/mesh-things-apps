import { lazyRouteComponent } from "@tanstack/react-router";
import { routes } from "@/router";

const CsvDownloadsPage = lazyRouteComponent(() => import("./page"), "CsvDownloadsPage");

export const csvDownloadsPage = {
  path: routes.consoleChild.csvDownloads,
  component: CsvDownloadsPage,
};
