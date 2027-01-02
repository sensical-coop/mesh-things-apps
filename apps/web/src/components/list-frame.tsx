import type { ReactElement, ReactNode } from "react";
import { PanelFrame } from "@/components/panel-frame";

export type ListFrameProps = {
  /** Left out when a `StatsSection` around the table names it: the frame then starts at the filters. */
  title?: ReactNode;
  /** `h1` on a list page; `h2`/`h3` for a table that is one section of a detail page. */
  heading?: "h1" | "h2" | "h3";
  description?: ReactNode;
  action?: ReactNode;
  /** Filters, on a strip above the table: `SmartFilterToolbar` at the start, `SegmentedFilter` at the end. */
  toolbar?: ReactNode;
  /**
   * On md+ the frame ends where the page does and a long table scrolls inside it (`data-fill` in styles.css).
   * For the table a page or tab is about: on by default with `h1`, off for one section among others.
   */
  fill?: boolean;
  children: ReactNode;
};

/** A `PanelFrame` holding a table: the title is a real heading, the table runs to the panel edge. */
export function ListFrame({
  title,
  heading: Heading = "h1",
  description,
  action,
  toolbar,
  fill = Heading === "h1",
  children,
}: ListFrameProps): ReactElement {
  const frame = (
    <PanelFrame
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
  return fill ? <div data-fill>{frame}</div> : frame;
}
