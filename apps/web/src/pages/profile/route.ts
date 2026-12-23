import { lazyRouteComponent } from "@tanstack/react-router";
import { routes } from "@/router";

const ProfilePage = lazyRouteComponent(() => import("./page"), "ProfilePage");

export const profilePage = {
  path: routes.consoleChild.profile,
  component: ProfilePage,
};
