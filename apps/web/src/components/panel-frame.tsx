import { cx } from "@mtt/ui/utils/cx";
import { Frame, FrameDescription, FrameHeader, FramePanel, FrameTitle } from "@mtt/ui/vendor/reui/frame";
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
  /** Left out when a section heading above the plate already names it: the plate is then only its content. */
  title?: ReactNode;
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
      {title ? (
        <FrameHeader>
          {/* Title and description are one block, so a taller action can't push them apart. */}
          <div className="grid gap-3 @sm:grid-cols-[minmax(0,1fr)_auto] @sm:items-center">
            <div className="min-w-0">
              <FrameTitle>{title}</FrameTitle>
              {description ? <FrameDescription>{description}</FrameDescription> : null}
            </div>
            {action ? <div className="flex shrink-0 flex-wrap gap-2 @sm:justify-end">{action}</div> : null}
          </div>
        </FrameHeader>
      ) : null}
      <FramePanel className={flush ? "flex min-h-0 flex-1 flex-col p-0" : undefined}>{children}</FramePanel>
    </Frame>
  );
}
