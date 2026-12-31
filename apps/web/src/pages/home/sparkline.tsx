import { cx } from "@mtt/ui/utils";
import type { ReactElement } from "react";

/** The shape of a series, stretched to its box. The number beside it carries the value. */
export function Sparkline({ values, className }: { values: ReadonlyArray<number>; className?: string }): ReactElement {
  const lowest = Math.min(...values);
  const range = Math.max(...values) - lowest || 1;
  const points = values.map((value, index) => `${index},${44 - ((value - lowest) / range) * 40}`).join(" ");
  return (
    <svg
      viewBox={`0 0 ${values.length - 1} 48`}
      preserveAspectRatio="none"
      aria-hidden
      className={cx("block text-accent-500", className)}
    >
      <polyline
        points={points}
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}
