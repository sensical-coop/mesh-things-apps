import { Tooltip, TooltipContent, TooltipTrigger } from "@mtt/ui/vendor/shadcn/tooltip";
import type { ReactElement } from "react";

/** Names an icon-only control on hover or keyboard focus. The control keeps its own `aria-label`. */
export function IconTooltip({
  label,
  side,
  children,
}: {
  /** Left out, the control has no tooltip. */
  label: string | undefined;
  side?: "top" | "right";
  children: ReactElement;
}): ReactElement {
  return (
    <Tooltip disabled={!label}>
      <TooltipTrigger render={children} />
      <TooltipContent side={side}>{label}</TooltipContent>
    </Tooltip>
  );
}
