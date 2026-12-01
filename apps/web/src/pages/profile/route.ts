import { routes } from "@/router";
import { lazyRouteComponent } from "@tanstack/react-router";

const ProfilePage = lazyRouteComponent(() => import("./page"), "ProfilePage");

export const profilePage = {
  path: routes.consoleChild.profile,
  component: ProfilePage,
};
