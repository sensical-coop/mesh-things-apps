import { Frame, FramePanel } from "@mtt/ui/vendor/reui/frame";
import type { ReactElement, ReactNode } from "react";

export function AuthCard({
  title,
  intro,
  children,
}: {
  title: ReactNode;
  intro?: ReactNode;
  children?: ReactNode;
}): ReactElement {
  const heading = <h1 className="text-title-2-medium text-text-primary">{title}</h1>;
  return (
    <Frame className="w-full shadow-card" spacing="lg">
      <FramePanel className="flex flex-col gap-6">
        {intro ? (
          <div className="flex flex-col gap-2">
            {heading}
            {intro}
          </div>
        ) : (
          heading
        )}
        {children}
      </FramePanel>
    </Frame>
  );
}
