import type { DeviceRead } from "@mtt/contracts";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { StateLabel } from "@/components/state-label";
import { deviceRoleLabel } from "../model";
import type { DeviceRoleLabels } from "../model";

export type DeviceRoleLabelProps = {
  device: Pick<DeviceRead, "role" | "is_gateway">;
};

export function DeviceRoleLabel({ device }: DeviceRoleLabelProps): ReactElement {
  const { formatMessage } = useIntl();
  const labels: DeviceRoleLabels = {
    client: formatMessage({ id: "feature.device.role.client", defaultMessage: "Client" }),
    client_mute: formatMessage({ id: "feature.device.role.clientMute", defaultMessage: "Client mute" }),
    client_hidden: formatMessage({ id: "feature.device.role.clientHidden", defaultMessage: "Client hidden" }),
    router: formatMessage({ id: "feature.device.role.router", defaultMessage: "Router" }),
    router_client: formatMessage({ id: "feature.device.role.routerClient", defaultMessage: "Router client" }),
    router_late: formatMessage({ id: "feature.device.role.routerLate", defaultMessage: "Router late" }),
    repeater: formatMessage({ id: "feature.device.role.repeater", defaultMessage: "Repeater" }),
    tracker: formatMessage({ id: "feature.device.role.tracker", defaultMessage: "Tracker" }),
    sensor: formatMessage({ id: "feature.device.role.sensor", defaultMessage: "Sensor" }),
    tak: formatMessage({ id: "feature.device.role.tak", defaultMessage: "TAK" }),
    tak_tracker: formatMessage({ id: "feature.device.role.takTracker", defaultMessage: "TAK tracker" }),
    lost_and_found: formatMessage({ id: "feature.device.role.lostAndFound", defaultMessage: "Lost and found" }),
    gateway: formatMessage({ id: "feature.device.role.gateway", defaultMessage: "Gateway" }),
    node: formatMessage({ id: "feature.device.role.node", defaultMessage: "Node" }),
  };
  return <StateLabel tone={device.is_gateway ? "info" : undefined}>{deviceRoleLabel(device, labels)}</StateLabel>;
}
