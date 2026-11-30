import { type ReactElement } from "react";
import { useIntl } from "react-intl";

/** A dark ring marks a gateway, the fill whether a device is live: the fleet map's encoding. */
export function DeviceMapLegend(): ReactElement {
  const { formatMessage } = useIntl();
  const item = "flex items-center gap-1.5 text-caption-1-medium text-text-primary";
  return (
    <div className="oa-squircle absolute top-3 left-3 z-10 flex items-center gap-3 bg-background-primary-default/90 px-3 py-1.5 shadow-card backdrop-blur-sm">
      <ul className="flex items-center gap-3">
        <li className={item}>
          <span className="size-3 rounded-full ring-[2.5px] ring-text-primary ring-inset" aria-hidden />
          {formatMessage({ id: "feature.device.kindBadge.gateway", defaultMessage: "Gateway" })}
        </li>
        <li className={item}>
          <span className="size-2.5 rounded-full ring-1 ring-text-primary/40 ring-inset" aria-hidden />
          {formatMessage({ id: "feature.device.kindBadge.node", defaultMessage: "Node" })}
        </li>
      </ul>
      <span className="h-3 w-px bg-separator-border" aria-hidden />
      <ul className="flex items-center gap-3">
        <li className={item}>
          <span className="size-2.5 rounded-full bg-accent-500" aria-hidden />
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
