import { routes } from "@/router";
import { lazyRouteComponent } from "@tanstack/react-router";

const ResetPasswordPage = lazyRouteComponent(() => import("./page"), "ResetPasswordPage");

export const authResetPasswordPage = {
  path: routes.resetPassword,
  component: ResetPasswordPage,
};
