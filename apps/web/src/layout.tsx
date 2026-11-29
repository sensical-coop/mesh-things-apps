import { authRepository } from "@/features/auth/repository";
import { isOwnerSession } from "@/features/auth/session";
import { cx } from "@mtt/ui/utils";
import { useQuery } from "@tanstack/react-query";
import { Navigate, Outlet, RouterProvider } from "@tanstack/react-router";
import { type ComponentProps, type ReactElement } from "react";
import { pageWidth } from "@/components/brand";
import { TermsBanner } from "@/features/terms/ui/terms-banner";
import { Footer } from "@/footer";
import { Header } from "@/header";
import { routes } from "@/router";
import { RouteError } from "@/components/route-error";
import { readApiError } from "@/lib/api-errors";

export function Layout({ router }: ComponentProps<typeof RouterProvider>): ReactElement {
  return <RouterProvider router={router} />;
}

export function Shell(): ReactElement {
  const me = useQuery(authRepository.me());

  if (me.isPending) {
    return <div className="min-h-svh bg-background-full" />;
  }
  if (me.error) {
    // Only a refused session signs the visitor out; a 429, a 5xx or the network going away does not.
    const status = readApiError(me.error).status;
    if (status === 401 || status === 403) return <Navigate to={routes.login} />;
    return (
      <main className={cx(pageWidth, "py-24")}>
        <RouteError error={me.error} reset={() => void me.refetch()} />
      </main>
    );
  }
  if (!isOwnerSession(me)) {
    return <Navigate to={routes.verifyPending} />;
  }

  return (
    <div className="flex min-h-svh min-w-0 flex-col bg-background-full">
      <Header />
      <main className={cx(pageWidth, "flex-1 pt-[calc(5.5rem+env(safe-area-inset-top))] pb-16 sm:pb-24")}>
        <TermsBanner />
        <Outlet />
      </main>
      <Footer />
    </div>
  );
}
