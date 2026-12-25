import type { ReactElement, ReactNode } from "react";
import { useIntl } from "react-intl";
import { DeviceStateMark } from "@/components/map/state-mark";

/**
 * The strip over a map's top edge: the legend, and `controls` on its right or under it when both don't fit.
 * Shape says the kind of device; fill whether it is live, and a live one pulses.
 */
export function DeviceMapLegend({ controls }: { controls?: ReactNode }): ReactElement {
  const { formatMessage } = useIntl();
  const item = "flex items-center gap-1.5 text-caption-1-medium text-text-primary";
  return (
    <div className="pointer-events-none absolute inset-x-4 top-4 z-10 flex flex-wrap items-start justify-between gap-2">
      <div className="oa-squircle flex min-h-8 flex-wrap items-center gap-x-3 gap-y-1 bg-background-primary-default/90 px-3 py-1.5 shadow-card backdrop-blur-sm">
        <ul className="flex items-center gap-3">
          <li className={item}>
            <span className="size-2.5 rounded-swatch ring-1 ring-text-primary/50 ring-inset" aria-hidden />
            {formatMessage({ id: "feature.device.kindBadge.gateway", defaultMessage: "Gateway" })}
          </li>
          <li className={item}>
            <span className="size-2.5 rounded-full ring-1 ring-text-primary/50 ring-inset" aria-hidden />
            {formatMessage({ id: "feature.device.kindBadge.node", defaultMessage: "Node" })}
          </li>
        </ul>
        <span className="h-3 w-px bg-separator-border" aria-hidden />
        <ul className="flex items-center gap-3">
          <li className={item}>
            <DeviceStateMark live className="size-2.5" />
            {formatMessage({ id: "feature.device.silentBadge.live", defaultMessage: "Live" })}
          </li>
          <li className={item}>
            <DeviceStateMark live={false} className="size-2.5" />
            {formatMessage({ id: "feature.device.silentBadge.silent", defaultMessage: "Silent" })}
          </li>
        </ul>
      </div>
      {controls ? <div className="pointer-events-auto">{controls}</div> : null}
    </div>
  );
}
