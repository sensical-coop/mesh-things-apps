import { lazyRouteComponent } from "@tanstack/react-router";
import { createElement } from "react";
import { NotFound } from "@/components/not-found";
import { requireUuid } from "@/lib/not-found";
import { consolePath, routes } from "@/router";

const MeshDetailPage = lazyRouteComponent(() => import("./page"), "MeshDetailPage");

export const meshDetailPage = {
  path: consolePath(routes.mesh),
  component: MeshDetailPage,
  beforeLoad: ({ params }: { params: { meshId: string } }) => requireUuid(params.meshId),
  notFoundComponent: () => createElement(NotFound, { kind: "mesh" }),
};
