import type { ReactElement } from "react";
import { StatusBadge } from "@/components/status-badge";
import type { DeviceState } from "../model";
import { useStateLabels } from "../use-device-labels";
import { DeviceBlockedLabel } from "./blocked-label";

/** Live, Silent or Blocked, already judged: a table row reads the same as the filter that shows it. */
export function LiveLabel({ state }: { state: DeviceState }): ReactElement {
  const labels = useStateLabels();
  if (state === "blocked") {
    return <DeviceBlockedLabel />;
  }
  return <StatusBadge tone={state === "live" ? "success" : "error"}>{labels[state]}</StatusBadge>;
}
