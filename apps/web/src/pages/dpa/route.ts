import { routes } from "@/router";
import { lazyRouteComponent } from "@tanstack/react-router";

const DpaPage = lazyRouteComponent(() => import("./page"), "DpaPage");

export const legalDpaPage = {
  path: routes.dpa,
  component: DpaPage,
};
