import { routes } from "@/router";
import { lazyRouteComponent } from "@tanstack/react-router";

const TermsPage = lazyRouteComponent(() => import("./page"), "TermsPage");

export const legalTermsPage = {
  path: routes.terms,
  component: TermsPage,
};
