import { lazyRouteComponent } from "@tanstack/react-router";
import { routes } from "@/router";

const TermsPage = lazyRouteComponent(() => import("./page"), "TermsPage");

export const legalTermsPage = {
  path: routes.terms,
  component: TermsPage,
};
