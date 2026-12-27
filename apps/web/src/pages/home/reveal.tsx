import { cx } from "@mtt/ui/utils";
import type { ReactElement, ReactNode } from "react";
import { useInView } from "./use-in-view";

export function LandingReveal({
  children,
  delayMs = 0,
  className,
}: {
  children: ReactNode;
  delayMs?: number;
  className?: string;
}): ReactElement {
  const [ref, inView] = useInView<HTMLDivElement>("0px 0px -10% 0px");

  return (
    <div
      ref={ref}
      data-inview={inView ? "" : undefined}
      className={cx("oa-reveal delay-(--delay)", className)}
      style={{ "--delay": `${delayMs}ms` }}
    >
      {children}
    </div>
  );
}
