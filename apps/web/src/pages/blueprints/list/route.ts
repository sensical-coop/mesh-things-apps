import { lazyRouteComponent } from "@tanstack/react-router";
import { routes } from "@/router";

const BlueprintsPage = lazyRouteComponent(() => import("./page"), "BlueprintsPage");

export const blueprintListPage = {
  path: routes.consoleChild.blueprints,
  component: BlueprintsPage,
};
