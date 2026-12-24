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
        {/* Title and action share one centre line; a description runs under the title. */}
        <div className="grid gap-x-3 gap-y-1 @sm:grid-cols-[minmax(0,1fr)_auto] @sm:items-center">
          <FrameTitle>{title}</FrameTitle>
          {description ? <FrameDescription className="@sm:col-start-1">{description}</FrameDescription> : null}
          {action ? (
            <div className="mt-2 flex shrink-0 flex-wrap gap-2 @sm:col-start-2 @sm:row-start-1 @sm:mt-0 @sm:justify-end">
              {action}
            </div>
          ) : null}
        </div>
      </FrameHeader>
      <FramePanel className={flush ? "flex min-h-0 flex-1 flex-col p-0" : undefined}>{children}</FramePanel>
    </Frame>
  );
}
