import { lazyRouteComponent } from "@tanstack/react-router";
import { routes } from "@/router";

const ForgotPasswordPage = lazyRouteComponent(() => import("./page"), "ForgotPasswordPage");

export const authForgotPasswordPage = {
  path: routes.forgotPassword,
  component: ForgotPasswordPage,
};
