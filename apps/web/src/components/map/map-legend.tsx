import type { ReactElement, ReactNode } from "react";
import { useIntl } from "react-intl";

/**
 * The strip over a map's top edge: the legend, and `controls` on its right or under it when both don't fit.
 * Shape says the kind of device; fill whether it is live, and a live one pulses.
 */
export function DeviceMapLegend({ controls }: { controls?: ReactNode }): ReactElement {
  const { formatMessage } = useIntl();
  const item = "flex items-center gap-1.5 text-caption-1-medium text-text-primary";
  return (
    <div className="pointer-events-none absolute inset-x-3 top-3 z-10 flex flex-wrap items-start justify-between gap-2">
      <div className="oa-squircle flex flex-wrap items-center gap-x-3 gap-y-1 bg-background-primary-default/90 px-3 py-1.5 shadow-card backdrop-blur-sm">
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
            <span className="relative flex size-2.5" aria-hidden>
              <span className="absolute inset-0 animate-ping rounded-full bg-accent-500 opacity-60 motion-reduce:hidden" />
              <span className="relative size-2.5 rounded-full bg-accent-500" />
            </span>
            {formatMessage({ id: "feature.device.silentBadge.live", defaultMessage: "Live" })}
          </li>
          <li className={item}>
            <span className="size-2.5 rounded-full bg-foreground-icon-tertiary" aria-hidden />
            {formatMessage({ id: "feature.device.silentBadge.silent", defaultMessage: "Silent" })}
          </li>
        </ul>
      </div>
      {controls ? <div className="pointer-events-auto">{controls}</div> : null}
    </div>
  );
}
