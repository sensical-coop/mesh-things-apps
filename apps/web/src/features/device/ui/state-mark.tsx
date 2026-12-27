import { cx } from "@mtt/ui/utils";
import type { ReactElement } from "react";
import type { DeviceState } from "../model";

/**
 * A device's state on a map and in its legend: filled green and pulsing while live, a hollow ring when not,
 * red for silent and grey for blocked, so live still stands out without colour or motion. A node is round, a gateway `square`; `className` gives the size.
 */
export function DeviceStateMark({
  state,
  square = false,
  className,
}: {
  state: DeviceState;
  square?: boolean;
  className: string;
}): ReactElement {
  const live = state === "live";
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
          live ? "bg-status-lime-text" : "border-3 bg-background-primary-default",
          state === "silent" && "border-accent-500",
          state === "blocked" && "border-text-tertiary",
        )}
      />
    </span>
  );
}
