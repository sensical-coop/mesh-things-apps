import { lazyRouteComponent } from "@tanstack/react-router";
import { consolePath, routes } from "@/router";

const BlueprintsPage = lazyRouteComponent(() => import("./page"), "BlueprintsPage");

export const blueprintListPage = {
  path: consolePath(routes.blueprints),
  component: BlueprintsPage,
};
