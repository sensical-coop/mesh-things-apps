import type { ReactElement } from "react";
import { SkeletonText } from "@/components/skeleton-text";

/** A form's labels and inputs while its values load. */
export function SkeletonFields({ fields = 3 }: { fields?: number }): ReactElement {
  return (
    <div className="flex flex-col gap-5" aria-hidden>
      {Array.from({ length: fields }, (_, i) => (
        <div key={i} className="flex flex-col gap-1.5 text-caption-1-medium">
          <div>
            <SkeletonText className="w-28" />
          </div>
          <div className="h-9 rounded-lg border border-separator-border bg-background-secondary-default" />
        </div>
      ))}
    </div>
  );
}
