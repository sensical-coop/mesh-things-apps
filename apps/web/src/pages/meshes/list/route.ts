import { routes } from "@/router";
import { lazyRouteComponent } from "@tanstack/react-router";

const MeshesPage = lazyRouteComponent(() => import("./page"), "MeshesPage");

export const meshListPage = {
  path: routes.consoleChild.meshes,
  component: MeshesPage,
};
