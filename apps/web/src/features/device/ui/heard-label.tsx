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

/** The same state with how long ago the device was heard: "Silent · 3 hours ago". */
export function DeviceHeardLabel({ device, live }: DeviceHeardLabelProps): ReactElement {
  const { formatMessage } = useIntl();
  const heard = deviceLastSeen(device);
  return (
    <StateLabel tone={live ? undefined : "error"}>
      {heard === null ? null : (
        <>
          {live
            ? formatMessage({ id: "feature.device.silentBadge.live", defaultMessage: "Live" })
            : formatMessage({ id: "feature.device.silentBadge.silent", defaultMessage: "Silent" })}
          {" · "}
        </>
      )}
      <RelativeTime iso={heard} />
    </StateLabel>
  );
}
