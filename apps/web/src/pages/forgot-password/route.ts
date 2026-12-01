import { routes } from "@/router";
import { lazyRouteComponent } from "@tanstack/react-router";

const ForgotPasswordPage = lazyRouteComponent(() => import("./page"), "ForgotPasswordPage");

export const authForgotPasswordPage = {
  path: routes.forgotPassword,
  component: ForgotPasswordPage,
};
