import type { DeviceRead } from "@mtt/contracts";
import { Chip } from "@mtt/ui/vendor/boardui/base/badges/chip";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { deviceRoleLabel } from "../model";
import type { DeviceRoleLabels } from "../model";

export type DeviceRoleBadgeProps = {
  device: Pick<DeviceRead, "role" | "is_gateway">;
};

export function DeviceRoleBadge({ device }: DeviceRoleBadgeProps): ReactElement {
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
  // Neutral: colour on a device says how it is doing, not what it is.
  return (
    <Chip variant="caption" color="neutral" className="rounded-full">
      {deviceRoleLabel(device, labels)}
    </Chip>
  );
}
