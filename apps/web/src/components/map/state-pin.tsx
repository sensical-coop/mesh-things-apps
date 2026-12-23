import { cx } from "@mtt/ui/utils/cx";
import { Tooltip, TooltipContent, TooltipTrigger } from "@mtt/ui/vendor/shadcn/tooltip";
import { Link } from "@tanstack/react-router";
import type { ReactElement } from "react";
import { routes } from "@/router";

/** A device on a map: a rounded square for a gateway, a dot for a node; accent and pulsing while live, grey once silent. */
export function DeviceStatePin({
  label,
  deviceUuid,
  gateway,
  live,
}: {
  label: string;
  deviceUuid: string;
  gateway: boolean;
  live: boolean;
}): ReactElement {
  const fill = live ? "bg-accent-500" : "bg-foreground-icon-tertiary";
  const shape = gateway ? "rounded-pin" : "rounded-full";
  return (
    <Tooltip>
      <TooltipTrigger
        delay={0}
        aria-label={label}
        className="relative flex size-5 cursor-pointer items-center justify-center rounded-md bg-transparent p-0 outline-hidden transition-transform hover:scale-125 focus-visible:ring-2 focus-visible:ring-border-focus-ring motion-reduce:transition-none"
        render={<Link to={routes.device} params={{ deviceUuid }} />}
      >
        {live ? (
          <span className={cx("absolute size-5 animate-ping opacity-40 motion-reduce:hidden", shape, fill)} />
        ) : null}
        <span
          className={cx(
            "relative shadow-card ring-2 ring-background-primary-default",
            gateway ? "size-3.5" : "size-3",
            shape,
            fill,
          )}
          aria-hidden
        />
      </TooltipTrigger>
      <TooltipContent sideOffset={8}>{label}</TooltipContent>
    </Tooltip>
  );
}
