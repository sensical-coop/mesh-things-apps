import type { ReactElement, ReactNode } from "react";
import { AuthHeader } from "@/components/auth-header";
import { PixelCanvas } from "@/components/pixel-canvas";
import { drawMorningBars } from "@/components/pixels";

/** The landing's page around one form, with its bars below. */
export function AuthShell({ children }: { children: ReactNode }): ReactElement {
  return (
    <div className="landing relative flex min-h-svh flex-col">
      <AuthHeader />
      <main className="landing-wrap landing-form flex w-full grow justify-center sm:items-center">
        <div className="w-full max-w-md lg:me-auto">{children}</div>
      </main>
      <PixelCanvas draw={drawMorningBars} animated className="landing-bars pointer-events-none w-full" />
    </div>
  );
}
