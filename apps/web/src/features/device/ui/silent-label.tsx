import type { DeviceRead } from "@mtt/contracts";
import { isSilent } from "@mtt/domain/shared/silence";
import type { ReactElement } from "react";
import { deviceLastSeen } from "../model";
import { LiveLabel } from "./live-label";

export type DeviceSilentLabelProps = {
  device: Pick<DeviceRead, "last_seen" | "discovered_at" | "publish_interval_seconds">;
};

export function DeviceSilentLabel({ device }: DeviceSilentLabelProps): ReactElement {
  return <LiveLabel live={!isSilent(deviceLastSeen(device), device.publish_interval_seconds)} />;
}
