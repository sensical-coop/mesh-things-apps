import type { ReactElement } from "react";
import { StateLabel } from "@/components/state-label";
import { useKindLabels } from "../use-device-labels";

export type DeviceKindLabelProps = {
  isGateway: boolean;
};

export function DeviceKindLabel({ isGateway }: DeviceKindLabelProps): ReactElement {
  const labels = useKindLabels();
  return <StateLabel tone={isGateway ? "info" : undefined}>{isGateway ? labels.gateway : labels.node}</StateLabel>;
}
