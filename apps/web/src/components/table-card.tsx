import { cx } from "@mtt/ui/utils";
import type { ReactElement, ReactNode } from "react";

/** A hand-written table inside a padded panel: its own white card, the table flush to its edges. `oa-cards` turns it into cards. */
export function TableCard({ children, className }: { children: ReactNode; className?: string }): ReactElement {
  return (
    <div
      className={cx(
        "@container/table overflow-auto rounded-xl border border-separator-border bg-background-primary-default md:@min-[39rem]/page:max-h-128",
        className,
      )}
    >
      {children}
    </div>
  );
}
