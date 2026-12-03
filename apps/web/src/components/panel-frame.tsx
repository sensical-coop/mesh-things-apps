import { Frame, FrameDescription, FrameHeader, FramePanel, FrameTitle } from "@mtt/ui/reui/frame";
import { cx } from "@mtt/ui/utils/cx";
import type { ReactElement, ReactNode } from "react";

/** A titled plate for a chart, map or list: title and description on grey, the content inset on white. */
export function PanelFrame({
  id,
  title,
  description,
  action,
  className,
  flush = false,
  children,
}: {
  /** Anchor for links that scroll to the plate. */
  id?: string;
  title: ReactNode;
  description?: ReactNode;
  /** Controls on the right of the title row, e.g. a view toggle or full screen. */
  action?: ReactNode;
  className?: string;
  /** Content runs to the panel edge and fills the frame's height, e.g. a map or a table. */
  flush?: boolean;
  children: ReactNode;
}): ReactElement {
  return (
    <Frame id={id} className={cx("min-w-0 shadow-card", className)}>
      <FrameHeader>
        <div
          className={cx(
            "flex flex-col gap-3 sm:flex-row sm:justify-between",
            // A lone title centres on the action; with a description the action stays at the top.
            description ? "sm:items-start" : "sm:items-center",
          )}
        >
          <div className="flex min-w-0 flex-col gap-1">
            <FrameTitle>{title}</FrameTitle>
            {description ? <FrameDescription>{description}</FrameDescription> : null}
          </div>
          {action ? <div className="flex shrink-0 flex-wrap gap-2 sm:justify-end">{action}</div> : null}
        </div>
      </FrameHeader>
      <FramePanel className={flush ? "flex min-h-0 flex-1 flex-col p-0" : undefined}>{children}</FramePanel>
    </Frame>
  );
}
