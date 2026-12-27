import type { DeviceRead } from "@mtt/contracts";
import { useIntl } from "react-intl";
import { nodeLabel, UNKNOWN_NODE } from "./model";

/** A node number as its registered device is titled, `Unknown relay` for the firmware's broadcast number, else in hex. */
export function useNodeName(byNode: ReadonlyMap<number, DeviceRead>): (node: number) => string {
  const { formatMessage } = useIntl();
  return (node) =>
    node === UNKNOWN_NODE && !byNode.has(node)
      ? formatMessage({ id: "page.meshes.detail.network.unknownNode", defaultMessage: "Unknown relay" })
      : nodeLabel(byNode.get(node), node);
}
