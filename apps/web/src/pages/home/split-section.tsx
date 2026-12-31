import { cx } from "@mtt/ui/utils";
import type { ReactElement, ReactNode } from "react";

/** A section with its heading on the left and its content beside it, or under it where there is no room. */
export function LandingSplitSection({
  id,
  heading,
  className,
  children,
}: {
  id?: string;
  heading: ReactNode;
  className?: string;
  children: ReactNode;
}): ReactElement {
  return (
    <section id={id} className={cx("landing-wrap landing-section", className)}>
      <div className="flex flex-wrap gap-x-14 gap-y-8">
        <h2 className="landing-h2 min-w-0 flex-[1_1_380px]">{heading}</h2>
        <div className="min-w-0 flex-[1_1_560px] lg:max-w-150">{children}</div>
      </div>
    </section>
  );
}
