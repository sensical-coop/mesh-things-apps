import type { ReactElement, ReactNode } from "react";
import { PanelFrame } from "@/components/panel-frame";

export type ListFrameProps = {
  /** Anchor for links that scroll to the table. */
  id?: string;
  /** Left out when a `StatsSection` around the table names it: the frame then starts at the filters. */
  title?: ReactNode;
  /** `h1` on a list page; `h2`/`h3` for a table that is one section of a detail page. */
  heading?: "h1" | "h2" | "h3";
  description?: ReactNode;
  /** The title row's one control, e.g. "Create mesh". */
  action?: ReactNode;
  /** Filters, on a strip above the table: `SmartFilterToolbar` at the start, `SegmentedFilter` at the end. */
  toolbar?: ReactNode;
  children: ReactNode;
};

/** A `PanelFrame` holding a table: the title is a real heading, the table runs to the panel edge. */
export function ListFrame({
  id,
  title,
  heading: Heading = "h1",
  description,
  action,
  toolbar,
  children,
}: ListFrameProps): ReactElement {
  return (
    <PanelFrame
      id={id}
      className="w-full"
      title={
        title ? (
          <Heading className={Heading === "h1" ? "text-title-3-semibold text-text-primary" : undefined}>
            {title}
          </Heading>
        ) : undefined
      }
      description={description}
      action={action}
      flush
    >
      {toolbar ? (
        <div className="flex flex-wrap items-center gap-2 border-b border-separator-border px-4 py-2">{toolbar}</div>
      ) : null}
      {children}
    </PanelFrame>
  );
}
