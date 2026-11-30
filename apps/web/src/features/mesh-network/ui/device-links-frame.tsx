import type { DeviceRead } from "@mtt/contracts";
import { cx } from "@mtt/ui/utils/cx";
import { useQuery } from "@tanstack/react-query";
import { type ReactElement, useMemo, useState } from "react";
import { useIntl } from "react-intl";
import { PanelFrame } from "@/components/panel-frame";
import { SkeletonRows } from "@/components/skeleton-rows";
import { StatusCopy } from "@/components/status-copy";
import { deviceTitle } from "@/features/device/model";
import { useMeshDevicesQuery } from "@/features/mesh/queries";
import { meshRepository } from "@/features/mesh/repository";
import { deviceNeighbours, nodeHex, nodePositions, pairLinks, routeCoordinates } from "../model";
import { LinksMap } from "./links-map";
import { NeighbourList } from "./neighbour-list";

/** Nodes this device hears and nodes that hear it over the last week, on a map beside the list. */
export function DeviceLinksFrame({ device }: { device: DeviceRead }): ReactElement {
  const { formatMessage } = useIntl();
  const [selected, setSelected] = useState<number | null>(null);
  const links = useQuery(meshRepository.links(device.mesh_id, { since: "7d", node_id: String(device.node_id) }));
  const meshDevices = useMeshDevicesQuery(device.mesh_id);
  const devices = useMemo(() => meshDevices.data ?? [], [meshDevices.data]);
  const byNode = useMemo(() => new Map(devices.map((d) => [d.node_id, d])), [devices]);
  const positions = useMemo(() => nodePositions(devices), [devices]);
  const pairs = useMemo(() => pairLinks(links.data ?? []), [links.data]);
  const neighbours = useMemo(() => deviceNeighbours(links.data ?? [], device.node_id), [links.data, device.node_id]);
  const nodeName = (node: number) => {
    const known = byNode.get(node);
    return known ? deviceTitle(known) : nodeHex(node);
  };
  const mappable = positions.has(device.node_id) && pairs.some((pair) => positions.has(pair.a) && positions.has(pair.b));
  const route = selected == null ? null : routeCoordinates([device.node_id, selected], positions);

  return (
    <PanelFrame
      title={formatMessage({ id: "page.devices.detail.links.title", defaultMessage: "Radio links" })}
      description={formatMessage({
        id: "page.devices.detail.links.description",
        defaultMessage:
          "Nodes this device heard (↓) and nodes that heard it (↑) over the last 7 days, with the best SNR each way. Select one to draw it on the map.",
      })}
    >
      {links.isPending ? <SkeletonRows rows={3} /> : null}
      {links.data?.length === 0 ? (
        <StatusCopy>
          {formatMessage({
            id: "page.devices.detail.links.none",
            defaultMessage: "No radio links heard for this device in the last 7 days.",
          })}
        </StatusCopy>
      ) : null}
      {neighbours.length ? (
        <div className={cx("grid grid-cols-1 gap-4", mappable && "lg:grid-cols-[minmax(0,1fr)_22rem]")}>
          {mappable ? <LinksMap pairs={pairs} positions={positions} devices={devices} route={route} className="h-[32rem]" /> : null}
          <div className={cx("min-h-0 overflow-y-auto pe-1", mappable && "max-h-[32rem]")}>
            <NeighbourList
              neighbours={neighbours}
              selected={selected}
              onSelect={(node) => setSelected((current) => (current === node ? null : node))}
              nodeName={nodeName}
            />
          </div>
        </div>
      ) : null}
    </PanelFrame>
  );
}
