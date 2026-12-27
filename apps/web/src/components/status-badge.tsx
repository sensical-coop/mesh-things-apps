import { Status, StatusIndicator, StatusLabel } from "@mtt/ui/vendor/diceui/status";
import type { ReactElement, ReactNode } from "react";

export type StatusBadgeProps = {
  /** `success`: working, and the dot pulses. `warning` and `error`: someone has to look. Leave it out when it is stopped or unknown. */
  tone?: "success" | "warning" | "error";
  title?: string;
  children: ReactNode;
};

/** How something that keeps running is doing right now. The dot sets it apart from a role, an access or a mark (`StateLabel`). */
export function StatusBadge({ tone, title, children }: StatusBadgeProps): ReactElement {
  return (
    <Status variant={tone} title={title} className="max-w-full min-w-0 align-middle">
      <StatusIndicator className={tone === "success" ? "motion-reduce:before:hidden" : "before:hidden"} />
      <StatusLabel>{children}</StatusLabel>
    </Status>
  );
}
