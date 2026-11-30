import { Frame, FrameDescription, FrameHeader, FramePanel } from "@mtt/ui/reui/frame";
import { cx } from "@mtt/ui/utils";
import { type ReactElement, type ReactNode } from "react";

export type ListFrameProps = {
  /** Anchor for links that scroll to the table. */
  id?: string;
  title: ReactNode;
  /** `h1` on a list page; `h2`/`h3` for a table that is one section of a detail page. */
  heading?: "h1" | "h2" | "h3";
  description?: ReactNode;
  /** The title row's one control, e.g. "Create mesh". */
  action?: ReactNode;
  /** Filters, on a strip above the table. */
  toolbar?: ReactNode;
  children: ReactNode;
};

/** A console table plate, same as `PanelFrame`: title on white, the table flush inside the grey content panel. */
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
    <Frame id={id} className="w-full min-w-0 shadow-card">
      <FrameHeader>
        <div
          className={cx(
            "flex flex-col gap-3 sm:flex-row sm:justify-between",
            description ? "sm:items-start" : "sm:items-center",
          )}
        >
          <div className="flex min-w-0 flex-col gap-1">
            <Heading
              className={cx(
                "min-w-0 font-heading text-text-primary",
                Heading === "h1" ? "text-title-3-semibold" : "text-body-medium text-text-primary/80",
              )}
            >
              {title}
            </Heading>
            {description ? <FrameDescription>{description}</FrameDescription> : null}
          </div>
          {action ? <div className="flex shrink-0 flex-wrap gap-2 sm:justify-end">{action}</div> : null}
        </div>
      </FrameHeader>
      <FramePanel className="flex min-h-0 flex-col p-0">
        {toolbar ? <div className="border-b border-separator-border px-4 py-2">{toolbar}</div> : null}
        {children}
      </FramePanel>
    </Frame>
  );
}
