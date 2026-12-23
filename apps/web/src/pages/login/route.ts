import { lazyRouteComponent } from "@tanstack/react-router";
import { routes } from "@/router";

const LoginPage = lazyRouteComponent(() => import("./page"), "LoginPage");

export const authLoginPage = {
  path: routes.login,
  component: LoginPage,
  validateSearch: (search: Record<string, unknown>): { accountDeleted?: true } => ({
    accountDeleted: search.accountDeleted === true || search.accountDeleted === "true" ? true : undefined,
  }),
};
