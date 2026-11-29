import { cx } from "@mtt/ui/utils";
import { type ReactElement, type ReactNode } from "react";

/** A hand-written table inside a padded panel: its own white card, the table flush to its edges. */
export function TableCard({ children, className }: { children: ReactNode; className?: string }): ReactElement {
  return (
    <div
      className={cx(
        "overflow-x-auto rounded-xl border border-separator-border bg-background-primary-default",
        className,
      )}
    >
      {children}
    </div>
  );
}
