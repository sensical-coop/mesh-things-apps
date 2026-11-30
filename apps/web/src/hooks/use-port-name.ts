import { defineMessages, useIntl } from "react-intl";
import { portnumLabel } from "@/features/mesh-network/model";

// The Meshtastic ports a mesh carries day to day; any other falls back to its name in words.
const NAMES = defineMessages({
  ADMIN_APP: { id: "port.ADMIN_APP", defaultMessage: "Admin" },
  ALERT_APP: { id: "port.ALERT_APP", defaultMessage: "Alert" },
  DETECTION_SENSOR_APP: { id: "port.DETECTION_SENSOR_APP", defaultMessage: "Detection sensor" },
  ENCRYPTED: { id: "port.ENCRYPTED", defaultMessage: "Encrypted" },
  MAP_REPORT_APP: { id: "port.MAP_REPORT_APP", defaultMessage: "Map report" },
  NEIGHBORINFO_APP: { id: "port.NEIGHBORINFO_APP", defaultMessage: "Neighbor info" },
  NODEINFO_APP: { id: "port.NODEINFO_APP", defaultMessage: "Node info" },
  PAXCOUNTER_APP: { id: "port.PAXCOUNTER_APP", defaultMessage: "Pax counter" },
  POSITION_APP: { id: "port.POSITION_APP", defaultMessage: "Position" },
  RANGE_TEST_APP: { id: "port.RANGE_TEST_APP", defaultMessage: "Range test" },
  ROUTING_APP: { id: "port.ROUTING_APP", defaultMessage: "Routing" },
  STORE_FORWARD_APP: { id: "port.STORE_FORWARD_APP", defaultMessage: "Store and forward" },
  TELEMETRY_APP: { id: "port.TELEMETRY_APP", defaultMessage: "Telemetry" },
  TEXT_MESSAGE_APP: { id: "port.TEXT_MESSAGE_APP", defaultMessage: "Text message" },
  TEXT_MESSAGE_COMPRESSED_APP: { id: "port.TEXT_MESSAGE_COMPRESSED_APP", defaultMessage: "Compressed text message" },
  TRACEROUTE_APP: { id: "port.TRACEROUTE_APP", defaultMessage: "Traceroute" },
  WAYPOINT_APP: { id: "port.WAYPOINT_APP", defaultMessage: "Waypoint" },
});

/** A Meshtastic port (`TELEMETRY_APP`) as the reader's language names it. */
export function usePortName(): (name: string) => string {
  const { formatMessage } = useIntl();
  return (name) => {
    if (Object.hasOwn(NAMES, name)) return formatMessage(NAMES[name as keyof typeof NAMES]);
    const words = portnumLabel(name);
    return words.charAt(0).toUpperCase() + words.slice(1);
  };
}
