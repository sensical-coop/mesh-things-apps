import { lazyRouteComponent } from "@tanstack/react-router";
import { routes } from "@/router";

const DevicesPage = lazyRouteComponent(() => import("./page"), "DevicesPage");

export const deviceListPage = {
  path: routes.consoleChild.devices,
  component: DevicesPage,
};
