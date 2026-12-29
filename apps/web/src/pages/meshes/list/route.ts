import { lazyRouteComponent } from "@tanstack/react-router";
import { consolePath, routes } from "@/router";

const MeshesPage = lazyRouteComponent(() => import("./page"), "MeshesPage");

export const meshListPage = {
  path: consolePath(routes.meshes),
  component: MeshesPage,
};
