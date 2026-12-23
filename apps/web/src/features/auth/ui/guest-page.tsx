import { useQuery } from "@tanstack/react-query";
import { Navigate } from "@tanstack/react-router";
import type { ReactElement, ReactNode } from "react";
import { AuthHeader } from "@/components/auth-header";
import { ShaderBackdrop } from "@/components/auth-shader-backdrop";
import { authRepository } from "@/features/auth/repository";
import { isOwnerSession } from "@/features/auth/session";
import { routes } from "@/router";

/** A page for signed-out visitors: an active session goes to meshes, an unverified one to verify-pending. */
export function GuestPage({ children }: { children: ReactNode }): ReactElement {
  const me = useQuery(authRepository.me());
  if (isOwnerSession(me)) {
    return <Navigate to={routes.meshes} />;
  }
  if (me.isSuccess && !me.data.is_active) {
    return <Navigate to={routes.verifyPending} />;
  }

  return (
    <main className="relative isolate flex min-h-svh items-center justify-center overflow-hidden bg-background-secondary-default px-4 py-16 sm:px-6 sm:py-24">
      <ShaderBackdrop />
      <AuthHeader />
      <div className="relative w-full max-w-md">{children}</div>
    </main>
  );
}
