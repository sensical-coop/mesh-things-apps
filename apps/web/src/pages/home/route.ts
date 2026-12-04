import { routes } from "@/router";
import { lazyRouteComponent } from "@tanstack/react-router";

const LandingPage = lazyRouteComponent(() => import("./page"), "LandingPage");

export const landingHomePage = {
  path: routes.home,
  component: LandingPage,
};
