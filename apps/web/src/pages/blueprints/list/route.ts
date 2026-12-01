import { routes } from "@/router";
import { lazyRouteComponent } from "@tanstack/react-router";

const BlueprintsPage = lazyRouteComponent(() => import("./page"), "BlueprintsPage");

export const blueprintListPage = {
  path: routes.consoleChild.blueprints,
  component: BlueprintsPage,
};
