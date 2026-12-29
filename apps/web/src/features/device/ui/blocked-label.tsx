import type { ReactElement } from "react";
import { StateLabel } from "@/components/state-label";
import { useStateLabels } from "../use-device-labels";

/** For a device whose packets are dropped. Allowed is the norm, so no label says it. */
export function DeviceBlockedLabel(): ReactElement {
  return <StateLabel>{useStateLabels().blocked}</StateLabel>;
}
