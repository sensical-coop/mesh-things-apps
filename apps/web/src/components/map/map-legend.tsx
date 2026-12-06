import type { ReactElement } from "react";
import { useIntl } from "react-intl";

/** Shape says the kind of device; fill whether it is live, and a live one pulses. */
export function DeviceMapLegend(): ReactElement {
  const { formatMessage } = useIntl();
  const item = "flex items-center gap-1.5 text-caption-1-medium text-text-primary";
  return (
    <div className="oa-squircle absolute top-3 left-3 z-10 flex items-center gap-3 bg-background-primary-default/90 px-3 py-1.5 shadow-card backdrop-blur-sm">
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
  );
}
