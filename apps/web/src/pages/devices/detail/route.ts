import { lazyRouteComponent } from "@tanstack/react-router";
import { createElement } from "react";
import { NotFound } from "@/components/not-found";
import { requireUuid } from "@/lib/not-found";
import { consolePath, routes } from "@/router";

const DeviceDetailPage = lazyRouteComponent(() => import("./page"), "DeviceDetailPage");

export const deviceDetailPage = {
  path: consolePath(routes.device),
  component: DeviceDetailPage,
  beforeLoad: ({ params }: { params: { deviceUuid: string } }) => requireUuid(params.deviceUuid),
  notFoundComponent: () => createElement(NotFound, { kind: "device" }),
};
