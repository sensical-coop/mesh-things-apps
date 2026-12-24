import { Button } from "@mtt/ui/vendor/boardui/base/buttons/button";
import { RiCloseLine } from "@remixicon/react";
import type { ReactElement, ReactNode } from "react";

export type DataTableBulkBarProps = {
  /** How many rows are selected, in words. */
  count: string;
  clearLabel: string;
  onClear: () => void;
  /** The buttons that act on the selection. */
  children: ReactNode;
};

/** What can be done with the selected rows, floating over the bottom of the table while any is. */
export function DataTableBulkBar({ count, clearLabel, onClear, children }: DataTableBulkBarProps): ReactElement {
  return (
    <div className="pointer-events-none sticky bottom-4 z-10 flex justify-center px-4 py-3">
      <div className="pointer-events-auto flex flex-wrap items-center gap-2 rounded-xl border border-separator-border bg-background-primary-default py-1.5 ps-4 pe-1.5 shadow-card transition duration-200 ease-out motion-reduce:transition-none starting:translate-y-2 starting:opacity-0">
        <span className="me-2 text-body-2-medium whitespace-nowrap text-text-primary tabular-nums">{count}</span>
        {children}
        <Button
          type="button"
          size="xs"
          variant="ghost"
          iconOnly
          leadingIcon={RiCloseLine}
          aria-label={clearLabel}
          onClick={onClear}
        />
      </div>
    </div>
  );
}
