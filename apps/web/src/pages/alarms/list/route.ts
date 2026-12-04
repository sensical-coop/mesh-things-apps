import { routes } from "@/router";
import { lazyRouteComponent } from "@tanstack/react-router";

const AlarmsPage = lazyRouteComponent(() => import("./page"), "AlarmsPage");

export const alarmListPage = {
  path: routes.consoleChild.alarms,
  component: AlarmsPage,
};
