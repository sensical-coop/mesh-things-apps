import { cx } from "@mtt/ui/utils/cx";
import { RiCheckLine } from "@remixicon/react";
import type { ReactElement } from "react";

export function RangeRow({
  selected,
  onClick,
  children,
}: {
  selected: boolean;
  onClick: () => void;
  children: string;
}): ReactElement {
  return (
    <button
      type="button"
      className={cx(
        "flex h-8 w-full items-center justify-between gap-3 rounded-lg px-3 text-left text-body-regular text-text-primary outline-hidden",
        "hover:bg-background-primary-hover",
        "focus-visible:ring-2 focus-visible:ring-border-focus-ring",
        selected && "bg-background-primary-default shadow-xs hover:bg-background-primary-default",
      )}
      aria-current={selected || undefined}
      onClick={onClick}
    >
      {children}
      {selected ? <RiCheckLine className="size-4 shrink-0 text-foreground-icon-secondary" aria-hidden /> : null}
    </button>
  );
}
