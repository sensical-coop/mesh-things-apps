import { cx } from "@mtt/ui/utils/cx";
import type { ReactElement, ReactNode } from "react";
import { SkeletonText } from "@/components/skeleton-text";

/** The Traffic or Topology tab while its code downloads: the range bar, then the figures passed as children. */
export function StatsTabSkeleton({ className, children }: { className: string; children: ReactNode }): ReactElement {
  return (
    <div className={cx("flex flex-col", className)} aria-hidden>
      <div className="flex flex-col gap-3 @2xl/page:flex-row @2xl/page:items-center @2xl/page:justify-between">
        <div className="text-body-2-regular">
          <SkeletonText className="w-96" />
        </div>
        <div className="h-8 w-32 shrink-0 rounded-lg border border-separator-border bg-background-secondary-default" />
      </div>
      {children}
    </div>
  );
}
