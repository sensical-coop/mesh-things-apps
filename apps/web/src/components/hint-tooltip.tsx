import { Tooltip, TooltipContent, TooltipTrigger } from "@mtt/ui/vendor/shadcn/tooltip";
import { useState } from "react";
import type { ReactElement, ReactNode } from "react";

/** Shows `hint` on hover, focus or tap of its children; renders the children alone when there is none. */
export function HintTooltip({ hint, children }: { hint?: string; children: ReactNode }): ReactElement {
  const [open, setOpen] = useState(false);
  if (!hint) {
    return <>{children}</>;
  }
  return (
    <Tooltip open={open} onOpenChange={setOpen}>
      {/* A touch screen has no hover, so a tap opens it too. */}
      <TooltipTrigger closeOnClick={false} onClick={() => setOpen(true)} className="cursor-help text-left">
        {children}
      </TooltipTrigger>
      <TooltipContent sideOffset={6}>{hint}</TooltipContent>
    </Tooltip>
  );
}
