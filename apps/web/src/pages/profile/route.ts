import { lazyRouteComponent } from "@tanstack/react-router";
import { consolePath, routes } from "@/router";

const ProfilePage = lazyRouteComponent(() => import("./page"), "ProfilePage");

export const profilePage = {
  path: consolePath(routes.profile),
  component: ProfilePage,
};
