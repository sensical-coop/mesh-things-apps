import { cx } from "@mtt/ui/utils/cx";
import type { ReactElement } from "react";
import { kpiPlateClass, kpiShellClass } from "@/components/kpi/kpi-shell";
import { SkeletonText } from "@/components/skeleton-text";

/** Figures that are not known yet, not even by name. `className` is the grid they will sit in. */
export function KpiSkeleton({
  className,
  tileClassName,
  tiles = 4,
}: {
  className: string;
  tileClassName?: string;
  tiles?: number;
}): ReactElement {
  return (
    <div className={cx("grid gap-3", className)} aria-hidden>
      {Array.from({ length: tiles }, (_, slot) => (
        <div key={slot} className={cx(kpiShellClass, "min-h-24 gap-1", kpiPlateClass, tileClassName)}>
          <div className="text-body-medium">
            <SkeletonText className="w-1/2" />
          </div>
          <div className="text-title-2-medium">
            <SkeletonText className="w-1/3" />
          </div>
        </div>
      ))}
    </div>
  );
}
