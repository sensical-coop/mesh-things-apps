import { routes } from "@/router";
import { lazyRouteComponent } from "@tanstack/react-router";

const VerifyPendingPage = lazyRouteComponent(() => import("./page"), "VerifyPendingPage");

export const authVerifyPendingPage = {
  path: routes.verifyPending,
  component: VerifyPendingPage,
};
