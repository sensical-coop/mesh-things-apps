import { lazyRouteComponent } from "@tanstack/react-router";
import { routes } from "@/router";

const AlarmsPage = lazyRouteComponent(() => import("./page"), "AlarmsPage");

export const alarmListPage = {
  path: routes.consoleChild.alarms,
  component: AlarmsPage,
};
