import { lazyRouteComponent } from "@tanstack/react-router";
import { routes } from "@/router";

const LandingPage = lazyRouteComponent(() => import("./page"), "LandingPage");

export const landingHomePage = {
  path: routes.home,
  component: LandingPage,
};
