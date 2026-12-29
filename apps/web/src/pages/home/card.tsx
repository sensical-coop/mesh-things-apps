import { Frame, FrameDescription, FrameHeader, FramePanel, FrameTitle } from "@mtt/ui/vendor/reui/frame";
import type { ComponentProps, ReactElement, ReactNode } from "react";

export function LandingCard({
  title,
  description,
  panelClass,
  ...panel
}: { title: ReactNode; description: ReactNode } & Omit<ComponentProps<typeof FramePanel>, "title" | "className"> & {
    panelClass?: string;
  }): ReactElement {
  return (
    <li>
      <Frame className="h-full shadow-card">
        <FrameHeader>
          <FrameTitle>{title}</FrameTitle>
          <FrameDescription>{description}</FrameDescription>
        </FrameHeader>
        <FramePanel className={panelClass} {...panel} />
      </Frame>
    </li>
  );
}
