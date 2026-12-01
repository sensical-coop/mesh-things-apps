import { routes } from "@/router";
import { lazyRouteComponent } from "@tanstack/react-router";

const VerifyEmailPage = lazyRouteComponent(() => import("./page"), "VerifyEmailPage");

export const authVerifyEmailPage = {
  path: routes.verifyEmail,
  component: VerifyEmailPage,
};
