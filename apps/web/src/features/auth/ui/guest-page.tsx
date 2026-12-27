import { Navigate } from "@tanstack/react-router";
import type { ReactElement, ReactNode } from "react";
import { AuthShell } from "@/components/auth-shell";
import { useSession } from "@/features/auth/queries";
import { routes } from "@/router";

/** A page for signed-out visitors: an active session goes to meshes, an unverified one to verify-pending. */
export function GuestPage({ children }: { children: ReactNode }): ReactElement {
  const { state } = useSession();
  if (state === "active") {
    return <Navigate to={routes.meshes} />;
  }
  if (state === "unverified") {
    return <Navigate to={routes.verifyPending} />;
  }
  return <AuthShell>{children}</AuthShell>;
}
