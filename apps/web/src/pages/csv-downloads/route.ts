import { routes } from "@/router";
import { lazyRouteComponent } from "@tanstack/react-router";

const CsvDownloadsPage = lazyRouteComponent(() => import("./page"), "CsvDownloadsPage");

export const csvDownloadsPage = {
  path: routes.consoleChild.csvDownloads,
  component: CsvDownloadsPage,
};
