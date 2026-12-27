import { lazyRouteComponent } from "@tanstack/react-router";

const OverviewPage = lazyRouteComponent(() => import("./page"), "OverviewPage");

export const overviewPage = {
  path: "/" as const,
  component: OverviewPage,
};
