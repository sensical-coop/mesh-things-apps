import { lazyRouteComponent } from "@tanstack/react-router";
import { routes } from "@/router";

const VerifyEmailPage = lazyRouteComponent(() => import("./page"), "VerifyEmailPage");

export const authVerifyEmailPage = {
  path: routes.verifyEmail,
  component: VerifyEmailPage,
};
