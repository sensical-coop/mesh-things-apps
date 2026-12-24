import type { ReactElement } from "react";
import { SkeletonText } from "@/components/skeleton-text";

const WIDTHS = ["w-11/12", "w-3/4", "w-5/6", "w-2/3"];

/** Lines of text while a list or a paragraph loads. */
export function SkeletonRows({ rows = 3 }: { rows?: number }): ReactElement {
  return (
    <div className="flex flex-col gap-2 text-body-regular" aria-hidden>
      {Array.from({ length: rows }, (_, i) => (
        <div key={i}>
          <SkeletonText className={WIDTHS[i % WIDTHS.length]} />
        </div>
      ))}
    </div>
  );
}
