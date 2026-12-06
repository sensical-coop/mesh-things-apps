import { lazyRouteComponent } from "@tanstack/react-router";
import { routes } from "@/router";

const VerifyPendingPage = lazyRouteComponent(() => import("./page"), "VerifyPendingPage");

export const authVerifyPendingPage = {
  path: routes.verifyPending,
  component: VerifyPendingPage,
};
