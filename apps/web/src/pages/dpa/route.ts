import { lazyRouteComponent } from "@tanstack/react-router";
import { routes } from "@/router";

const DpaPage = lazyRouteComponent(() => import("./page"), "DpaPage");

export const legalDpaPage = {
  path: routes.dpa,
  component: DpaPage,
};
