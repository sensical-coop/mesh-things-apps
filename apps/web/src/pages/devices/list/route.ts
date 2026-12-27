import { lazyRouteComponent } from "@tanstack/react-router";
import { consolePath, routes } from "@/router";

const DevicesPage = lazyRouteComponent(() => import("./page"), "DevicesPage");

export const deviceListPage = {
  path: consolePath(routes.devices),
  component: DevicesPage,
};
