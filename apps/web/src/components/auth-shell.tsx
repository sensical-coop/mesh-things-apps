import type { ReactElement, ReactNode } from "react";
import { AuthHeader } from "@/components/auth-header";

/** The landing's page around one card. */
export function AuthShell({ children }: { children: ReactNode }): ReactElement {
  return (
    <div className="landing flex min-h-svh flex-col">
      <AuthHeader />
      <main className="landing-wrap flex w-full grow items-center justify-center py-8">
        <div className="w-full max-w-md">{children}</div>
      </main>
    </div>
  );
}
