import { lazyRouteComponent } from "@tanstack/react-router";
import { routes } from "@/router";

const OverviewPage = lazyRouteComponent(() => import("./page"), "OverviewPage");

export const overviewPage = {
  path: routes.consoleChild.index,
  component: OverviewPage,
};
