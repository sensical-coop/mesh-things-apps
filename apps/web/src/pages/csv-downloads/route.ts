import { lazyRouteComponent } from "@tanstack/react-router";
import { consolePath, routes } from "@/router";

const CsvDownloadsPage = lazyRouteComponent(() => import("./page"), "CsvDownloadsPage");

export const csvDownloadsPage = {
  path: consolePath(routes.csvDownloads),
  component: CsvDownloadsPage,
};
