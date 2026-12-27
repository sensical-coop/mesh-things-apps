import type { ReactElement, ReactNode } from "react";
import { LandingReveal } from "./reveal";

export function LandingSection({
  id,
  heading,
  children,
}: {
  id?: string;
  heading: ReactNode;
  children: ReactNode;
}): ReactElement {
  return (
    <section id={id} className="scroll-mt-24">
      <LandingReveal>
        <h2 className="mx-auto max-w-2xl text-center text-title-1-medium text-balance text-text-primary sm:text-display-3-medium">
          {heading}
        </h2>
      </LandingReveal>
      <LandingReveal className="mt-12 sm:mt-16">{children}</LandingReveal>
    </section>
  );
}
