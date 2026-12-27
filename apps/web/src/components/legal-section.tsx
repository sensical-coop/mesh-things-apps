import { cx } from "@mtt/ui/utils";
import type { ReactElement, ReactNode } from "react";

export function LegalSection({
  id,
  heading,
  className,
  children,
}: {
  id: string;
  heading: string;
  className?: string;
  children: ReactNode;
}): ReactElement {
  return (
    <section id={id} className={cx("flex scroll-mt-20 flex-col gap-2", className)}>
      <h3 className="text-title-3-medium text-text-primary">{heading}</h3>
      {children}
    </section>
  );
}
