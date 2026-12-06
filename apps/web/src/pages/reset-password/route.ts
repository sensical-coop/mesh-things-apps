import { lazyRouteComponent } from "@tanstack/react-router";
import { routes } from "@/router";

const ResetPasswordPage = lazyRouteComponent(() => import("./page"), "ResetPasswordPage");

export const authResetPasswordPage = {
  path: routes.resetPassword,
  component: ResetPasswordPage,
};
