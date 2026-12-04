import { routes } from "@/router";
import { lazyRouteComponent } from "@tanstack/react-router";

const DevicesPage = lazyRouteComponent(() => import("./page"), "DevicesPage");

export const deviceListPage = {
  path: routes.consoleChild.devices,
  component: DevicesPage,
};
