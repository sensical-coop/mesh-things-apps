import { cx } from "@mtt/ui/utils/cx";
import type { ReactElement } from "react";

/** Stands in for a word or two, inside the element that will hold them: it takes that text's size and line. */
export function SkeletonText({ className }: { className?: string }): ReactElement {
  return (
    <span aria-hidden className={cx("oa-skeleton-bar inline-block h-[0.75em] max-w-full align-middle", className)} />
  );
}
