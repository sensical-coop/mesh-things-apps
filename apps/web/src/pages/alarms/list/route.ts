import { lazyRouteComponent } from "@tanstack/react-router";
import { consolePath, routes } from "@/router";

const AlarmsPage = lazyRouteComponent(() => import("./page"), "AlarmsPage");

export const alarmListPage = {
  path: consolePath(routes.alarms),
  component: AlarmsPage,
};
