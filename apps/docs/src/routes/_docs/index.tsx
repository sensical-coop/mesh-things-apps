import { createFileRoute, redirect } from "@tanstack/react-router";
import { docsPath, LANDING_SLUG } from "@/lib/paths";

export const Route = createFileRoute("/_docs/")({
  beforeLoad: () => {
    throw redirect({ href: docsPath(`/${LANDING_SLUG}`) });
  },
});
