import { cx } from "@mtt/ui/utils";
import type { ReactElement, ReactNode } from "react";
import { SkeletonText } from "@/components/skeleton-text";

export function StatsTabSkeleton({ className, children }: { className: string; children: ReactNode }): ReactElement {
  return (
    <div className={cx("flex flex-col", className)} aria-hidden>
      <div className="flex flex-col gap-3 @2xl/page:flex-row @2xl/page:items-center @2xl/page:justify-between">
        <div className="flex flex-col gap-0.5">
          <div className="text-title-3-semibold">
            <SkeletonText className="w-24" />
          </div>
          <div className="text-body-2-regular">
            <SkeletonText className="w-96" />
          </div>
        </div>
        <div className="h-8 w-32 shrink-0 rounded-lg border border-separator-border bg-background-secondary-default" />
      </div>
      {children}
    </div>
  );
}
