import { lazyRouteComponent } from "@tanstack/react-router";
import { routes } from "@/router";

const MeshesPage = lazyRouteComponent(() => import("./page"), "MeshesPage");

export const meshListPage = {
  path: routes.consoleChild.meshes,
  component: MeshesPage,
};
