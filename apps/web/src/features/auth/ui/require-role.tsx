import type { OwnerProfile } from "@mtt/contracts";
import { Navigate } from "@tanstack/react-router";
import type { ReactElement, ReactNode } from "react";
import { useMe } from "@/features/auth/use-me";
import { routes } from "@/router";

/**
 * A console page only some roles open. Renders nothing while `me` loads, so the page
 * does not fetch, then sends anyone `allow` refuses to the mesh list.
 */
export function RequireRole({
  allow,
  children,
}: {
  allow: (me: OwnerProfile) => boolean;
  children: ReactNode;
}): ReactElement | null {
  const { me } = useMe();
  if (!me) {
    return null;
  }
  return allow(me) ? <>{children}</> : <Navigate to={routes.meshes} replace />;
}
