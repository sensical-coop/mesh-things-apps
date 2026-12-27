import { lazyRouteComponent } from "@tanstack/react-router";
import { createElement } from "react";
import { NotFound } from "@/components/not-found";
import { requireUuid } from "@/lib/not-found";
import { consolePath, routes } from "@/router";

const BlueprintPage = lazyRouteComponent(() => import("./page"), "BlueprintPage");

export const blueprintDetailPage = {
  path: consolePath(routes.blueprint),
  component: BlueprintPage,
  beforeLoad: ({ params }: { params: { blueprintId: string } }) => requireUuid(params.blueprintId),
  notFoundComponent: () => createElement(NotFound, { kind: "blueprint" }),
};
