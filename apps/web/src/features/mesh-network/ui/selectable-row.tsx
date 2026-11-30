import { cx } from "@mtt/ui/utils/cx";
import type { ReactElement, ReactNode } from "react";

/**
 * A list row that toggles what the links map highlights; cyan while selected, like the route it draws.
 * `action` sits beside the row, outside its button, e.g. a link to the node's own page.
 */
export function SelectableRow({
  active,
  onClick,
  action,
  children,
}: {
  active: boolean;
  onClick: () => void;
  action?: ReactNode;
  children: ReactNode;
}): ReactElement {
  return (
    <li className="flex items-center gap-1">
      <button
        type="button"
        aria-pressed={active}
        onClick={onClick}
        className={cx(
          "flex w-full min-w-0 flex-col gap-1.5 rounded-lg border-s-2 border-transparent px-3 py-2.5 text-left outline-hidden transition-colors",
          "hover:bg-background-primary-hover focus-visible:ring-2 focus-visible:ring-border-focus-ring",
          active && "border-cyan-500 bg-background-secondary-default",
        )}
      >
        {children}
      </button>
      {action}
    </li>
  );
}
