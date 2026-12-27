import type { ReactElement, ReactNode } from "react";

/** One titled group of a detail page: its heading sits on the page, above the cards or the table. */
export function StatsSection({
  id,
  title,
  badge,
  description,
  children,
}: {
  id?: string;
  title: string;
  /** Beside the title: how the group is doing. */
  badge?: ReactNode;
  description?: string;
  children: ReactNode;
}): ReactElement {
  return (
    <section id={id} className="flex scroll-mt-6 flex-col gap-4">
      <div className="flex flex-col gap-0.5">
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
          <h2 className="text-title-3-semibold text-text-primary">{title}</h2>
          {badge}
        </div>
        {description ? <p className="text-body-2-regular text-pretty text-text-secondary">{description}</p> : null}
      </div>
      {children}
    </section>
  );
}
