import type { ReactElement, ReactNode } from "react";

/** At module level, so React calls it once per error and typing afterwards doesn't scroll back to it. */
function reveal(node: HTMLElement | null) {
  node?.scrollIntoView({ block: "nearest" });
}

/** Why something the user asked for didn't happen. It scrolls into view, as a long form can hide it. */
export function ErrorCopy({ children }: { children: ReactNode }): ReactElement {
  return (
    <div ref={reveal} role="alert" className="flex flex-col gap-1 text-body-regular text-text-error-primary">
      {children}
    </div>
  );
}
