import { Frame, FrameDescription, FrameHeader, FramePanel, FrameTitle } from "@mtt/ui/reui/frame";
import { cx } from "@mtt/ui/utils/cx";
import type { ReactElement, ReactNode } from "react";

/** A titled plate for a chart, map or list: title and description on grey, the content inset on white. */
export function PanelFrame({
  title,
  description,
  action,
  className,
  children,
}: {
  title: ReactNode;
  description?: ReactNode;
  /** Controls on the right of the title row, e.g. a view toggle or full screen. */
  action?: ReactNode;
  className?: string;
  children: ReactNode;
}): ReactElement {
  return (
    <Frame className={cx("min-w-0 shadow-card", className)}>
      <FrameHeader>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex min-w-0 flex-col gap-1">
            <FrameTitle>{title}</FrameTitle>
            {description ? <FrameDescription>{description}</FrameDescription> : null}
          </div>
          {action ? <div className="flex shrink-0 flex-wrap gap-2 sm:justify-end">{action}</div> : null}
        </div>
      </FrameHeader>
      <FramePanel>{children}</FramePanel>
    </Frame>
  );
}
