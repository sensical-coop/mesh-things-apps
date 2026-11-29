import type { DeviceRead } from "@mtt/contracts";
import { Link } from "@tanstack/react-router";
import type { ReactElement } from "react";
import { deviceTitle } from "@/features/device/model";
import { routes } from "@/router";
import { trafficNodeLabel } from "../model";

/** A node in a traffic table: its device's name and page when registered, else its hex number. */
export function TrafficNodeLink({
  node,
  byUuid,
}: {
  node: { node_id: number; device_uuid: string | null };
  byUuid: Map<string, DeviceRead>;
}): ReactElement {
  const text = trafficNodeLabel(node, byUuid, deviceTitle);
  return node.device_uuid ? (
    <Link
      to={routes.device}
      params={{ deviceUuid: node.device_uuid }}
      className="rounded-full outline-hidden hover:text-accent-500 focus-visible:ring-2 focus-visible:ring-border-focus-ring"
    >
      {text}
    </Link>
  ) : (
    <span className="text-text-secondary tabular-nums">{text}</span>
  );
}
