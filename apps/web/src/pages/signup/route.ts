import { lazyRouteComponent } from "@tanstack/react-router";
import { routes } from "@/router";

const SignupPage = lazyRouteComponent(() => import("./page"), "SignupPage");

export const authSignupPage = {
  path: routes.signup,
  component: SignupPage,
};
