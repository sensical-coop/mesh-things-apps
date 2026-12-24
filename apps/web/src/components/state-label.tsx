import { cx } from "@mtt/ui/utils";
import type { ReactElement, ReactNode } from "react";

const DOT = { warning: "bg-status-orange-text", error: "bg-status-rose-text" };

export type StateLabelProps = {
  /** Only for a state someone has to look at. Leave it out when all is well. */
  tone?: keyof typeof DOT;
  title?: string;
  children: ReactNode;
};

/** A state in words, with a dot only when it needs attention: a fill on every row hides the one that matters. */
export function StateLabel({ tone, title, children }: StateLabelProps): ReactElement {
  return (
    <span
      className={cx(
        "inline-flex max-w-full min-w-0 items-center gap-1.5 align-top text-body-2-regular",
        // In a column the dot hangs in the padding, so every label starts on the header's line.
        tone
          ? "text-text-primary first:in-[:is(td,dd)]:-ms-3 first:in-[:is(td,dd)]:max-w-[calc(100%+(--spacing(3)))]"
          : "text-text-secondary",
      )}
      title={title}
    >
      {tone ? <span aria-hidden className={cx("size-1.5 shrink-0 rounded-full", DOT[tone])} /> : null}
      <span className="min-w-0 truncate">{children}</span>
    </span>
  );
}
