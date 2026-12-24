import type { DeviceRead } from "@mtt/contracts";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { RelativeTime } from "@/components/relative-time";
import { StateLabel } from "@/components/state-label";
import { deviceLastSeen } from "../model";

export type DeviceHeardLabelProps = {
  device: Pick<DeviceRead, "last_seen" | "discovered_at">;
  /** Judged by the list, so a row reads the same as the filter that shows it. */
  live: boolean;
};

/** The same state with how long ago the device was heard, beside it. */
export function DeviceHeardLabel({ device, live }: DeviceHeardLabelProps): ReactElement {
  const { formatMessage } = useIntl();
  const heard = deviceLastSeen(device);
  const tone = live ? undefined : "error";
  if (heard === null) {
    return (
      <StateLabel tone={tone}>
        <RelativeTime iso={null} />
      </StateLabel>
    );
  }
  return (
    <span className="inline-flex max-w-full min-w-0 items-center gap-2 text-text-secondary">
      <StateLabel tone={tone}>
        {live
          ? formatMessage({ id: "feature.device.silentBadge.live", defaultMessage: "Live" })
          : formatMessage({ id: "feature.device.silentBadge.silent", defaultMessage: "Silent" })}
      </StateLabel>
      <span className="min-w-0 truncate">
        <RelativeTime iso={heard} />
      </span>
    </span>
  );
}
