import { cx } from "@mtt/ui/utils/cx";
import type { ReactElement } from "react";

/** Holds the place of a chart or a map: give it their height. */
export function SkeletonBlock({ className }: { className?: string }): ReactElement {
  return (
    <div aria-hidden className={cx("oa-squircle-inset flex overflow-hidden opacity-50", className)}>
      <div className="oa-skeleton-bar flex-1" />
    </div>
  );
}
