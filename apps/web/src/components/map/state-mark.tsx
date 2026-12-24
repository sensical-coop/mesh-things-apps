import { cx } from "@mtt/ui/utils/cx";
import type { ReactElement } from "react";

/**
 * A device's state on a map and in its legend: filled green and pulsing while live, a hollow red ring once silent,
 * so the two still differ without colour or motion. A node is round, a gateway `square`; `className` gives the size.
 */
export function DeviceStateMark({
  live,
  square = false,
  className,
}: {
  live: boolean;
  square?: boolean;
  className: string;
}): ReactElement {
  const shape = square ? "rounded-pin" : "rounded-full";
  return (
    <span className={cx("relative flex", shape, className)} aria-hidden>
      {live ? (
        <span
          className={cx("absolute -inset-1 animate-ping bg-status-lime-text opacity-40 motion-reduce:hidden", shape)}
        />
      ) : null}
      <span
        className={cx(
          "relative size-full",
          shape,
          live ? "bg-status-lime-text" : "border-3 border-status-rose-text bg-background-primary-default",
        )}
      />
    </span>
  );
}
