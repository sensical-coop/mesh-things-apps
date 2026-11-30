import { Tooltip, TooltipContent, TooltipTrigger } from "@mtt/ui/components/ui/tooltip";
import { cx } from "@mtt/ui/utils/cx";
import { Link } from "@tanstack/react-router";
import type { ReactElement } from "react";
import { routes } from "@/router";

/** A gateway on the fleet map: square, so it reads apart from the round nodes; coloured by whether it is live. */
export function FleetGatewayPin({ label, deviceUuid, live }: { label: string; deviceUuid: string; live: boolean }): ReactElement {
  const fill = live ? "bg-accent-500" : "bg-foreground-icon-tertiary";
  return (
    <Tooltip>
      <TooltipTrigger
        delay={0}
        aria-label={label}
        className="relative flex size-5 cursor-pointer items-center justify-center rounded-md bg-transparent p-0 outline-hidden transition-transform hover:scale-125 focus-visible:ring-2 focus-visible:ring-border-focus-ring motion-reduce:transition-none"
        render={<Link to={routes.device} params={{ deviceUuid }} />}
      >
        {live ? <span className={cx("absolute size-5 animate-ping rounded-md opacity-40 motion-reduce:hidden", fill)} /> : null}
        <span className={cx("relative size-3 rounded-[4px] shadow-card ring-2 ring-background-primary-default", fill)} aria-hidden />
      </TooltipTrigger>
      <TooltipContent sideOffset={8}>{label}</TooltipContent>
    </Tooltip>
  );
}
