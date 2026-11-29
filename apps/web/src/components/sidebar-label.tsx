import { cx } from "@mtt/ui/utils";
import { type ReactElement, type ReactNode } from "react";

/** Text in the console rail that fades and folds away when the rail collapses to icons. */
export function SidebarLabel({ children, className }: { children: ReactNode; className?: string }): ReactElement {
  return (
    <span
      className={cx(
        "flex max-w-48 min-w-0 items-center overflow-clip opacity-100 blur-0",
        "duration-300 ease-(--ease-morph) motion-safe:transition-[max-width,opacity,filter]",
        "group-data-[collapsed=true]/sidebar:max-w-0 group-data-[collapsed=true]/sidebar:opacity-0 group-data-[collapsed=true]/sidebar:blur-[3px]",
        className,
      )}
    >
      {children}
    </span>
  );
}
