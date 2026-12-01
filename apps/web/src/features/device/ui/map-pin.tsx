import { Tooltip, TooltipContent, TooltipTrigger } from "@mtt/ui/components/ui/tooltip";
import { type ReactElement } from "react";
import { DeviceDot } from "@/features/device/ui/device-dot";

export type DeviceMapPinProps = {
  isGateway: boolean;
  label: string;
  pulse?: boolean;
};

export function DeviceMapPin({ isGateway, label, pulse }: DeviceMapPinProps): ReactElement {
  return (
    <Tooltip>
      <TooltipTrigger
        delay={0}
        aria-label={label}
        className="relative flex size-5 items-center justify-center rounded-full bg-transparent p-0 outline-hidden focus-visible:ring-2 focus-visible:ring-border-focus-ring"
      >
        <DeviceDot isGateway={isGateway} pulse={pulse} />
      </TooltipTrigger>
      <TooltipContent sideOffset={8}>{label}</TooltipContent>
    </Tooltip>
  );
}
