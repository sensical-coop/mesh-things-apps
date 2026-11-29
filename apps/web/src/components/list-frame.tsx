import { Frame, FrameDescription, FrameHeader, FramePanel } from "@mtt/ui/reui/frame";
import { cx } from "@mtt/ui/utils";
import { type ReactElement, type ReactNode } from "react";

export type ListFrameProps = {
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

/** A console table plate: the title row on grey and the table flush on white, no inset around it. */
export function ListFrame({
  title,
  heading: Heading = "h1",
  description,
  action,
  toolbar,
  children,
}: ListFrameProps): ReactElement {
  return (
    <Frame dense spacing="sm" className="w-full min-w-0 overflow-hidden bg-background-secondary-default">
      <FrameHeader>
        <div className="flex w-full flex-wrap items-center justify-between gap-3">
          <div className="flex min-w-0 flex-1 flex-col gap-0.5">
            <Heading
              className={cx(
                "min-w-0 text-text-primary",
                Heading === "h1" ? "text-title-3-semibold" : "text-body-medium",
              )}
            >
              {title}
            </Heading>
            {description ? <FrameDescription className="text-body-2-regular">{description}</FrameDescription> : null}
          </div>
          {action ? <div className="shrink-0">{action}</div> : null}
        </div>
      </FrameHeader>
      <FramePanel className="flex min-h-0 flex-col bg-background-primary-default p-0 shadow-none">
        {toolbar ? <div className="border-b border-separator-border px-4 py-2">{toolbar}</div> : null}
        {children}
      </FramePanel>
    </Frame>
  );
}
