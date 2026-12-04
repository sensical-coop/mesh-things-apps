import { routes } from "@/router";
import { lazyRouteComponent } from "@tanstack/react-router";

const SignupPage = lazyRouteComponent(() => import("./page"), "SignupPage");

export const authSignupPage = {
  path: routes.signup,
  component: SignupPage,
};
