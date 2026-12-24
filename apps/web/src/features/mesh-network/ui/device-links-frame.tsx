import type { DeviceRead } from "@mtt/contracts";
import { cx } from "@mtt/ui/utils/cx";
import { Button } from "@mtt/ui/vendor/boardui/base/buttons/button";
import { RiMapPinLine } from "@remixicon/react";
import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { PanelFrame } from "@/components/panel-frame";
import { SkeletonBlock } from "@/components/skeleton-block";
import { StatusCopy } from "@/components/status-copy";
import { deviceTitle } from "@/features/device/model";
import { useMeshDevicesQuery } from "@/features/mesh/queries";
import { meshRepository } from "@/features/mesh/repository";
import { deviceNeighbours, LINK_WINDOWS, nodeHex, nodePositions, pairLinks, routeCoordinates } from "../model";
import { LinksMap } from "./links-map";
import { NeighbourList } from "./neighbour-list";
import { useStatsRange } from "./stats-range-bar";

/**
 * Nodes this device hears and nodes that hear it over the range, on a map beside the list.
 * With no position of its own, it offers `onSetLocation` (absent for viewers) to unlock the map and distances.
 */
export function DeviceLinksFrame({
  device,
  onSetLocation,
}: {
  device: DeviceRead;
  onSetLocation?: () => void;
}): ReactElement {
  const { formatMessage } = useIntl();
  const [range] = useStatsRange();
  const [selected, setSelected] = useState<number | null>(null);
  const links = useQuery(
    meshRepository.links(device.mesh_id, { since: LINK_WINDOWS[range], node_id: String(device.node_id) }),
  );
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
  const located = positions.has(device.node_id);
  const mappable = located && pairs.some((pair) => positions.has(pair.a) && positions.has(pair.b));
  const locate = !located && neighbours.length > 0;
  const route = selected == null ? null : routeCoordinates([device.node_id, selected], positions);
  const description = [
    formatMessage({
      id: "page.devices.detail.links.description",
      defaultMessage: "Nodes this device heard (↓) and nodes that heard it (↑), with the best SNR each way.",
    }),
    LINK_WINDOWS[range] !== range
      ? formatMessage({
          id: "page.devices.detail.links.daily",
          defaultMessage: "Links are kept by the day, so this covers the last 24 hours.",
        })
      : null,
    mappable
      ? formatMessage({
          id: "page.devices.detail.links.selectHint",
          defaultMessage: "Select one to draw it on the map.",
        })
      : null,
    locate
      ? formatMessage({
          id: "page.devices.detail.links.locate",
          defaultMessage: "Give this device a location to see its links on a map and how far they reach.",
        })
      : null,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <PanelFrame
      title={formatMessage({ id: "page.devices.detail.links.title", defaultMessage: "Radio links" })}
      description={description}
      action={
        locate && onSetLocation ? (
          <Button type="button" size="xs" variant="secondary" leadingIcon={RiMapPinLine} onClick={onSetLocation}>
            {formatMessage({ id: "feature.device.location.set", defaultMessage: "Set location" })}
          </Button>
        ) : undefined
      }
    >
      {links.isPending ? <SkeletonBlock className="h-128" /> : null}
      {links.data?.length === 0 ? (
        <StatusCopy>
          {formatMessage({
            id: "page.devices.detail.links.none",
            defaultMessage: "No radio links heard for this device in this range.",
          })}
        </StatusCopy>
      ) : null}
      {neighbours.length ? (
        <div className={cx("grid grid-cols-1 gap-4", mappable && "@3xl:grid-cols-[minmax(0,1fr)_24rem]")}>
          {mappable ? (
            <LinksMap pairs={pairs} positions={positions} devices={devices} route={route} className="h-128" />
          ) : null}
          <div className={cx("-mx-3.5 min-h-0 overflow-y-auto px-3.5", mappable && "max-h-128")}>
            <NeighbourList
              neighbours={neighbours}
              selected={selected}
              onSelect={(node) => setSelected((current) => (current === node ? null : node))}
              nodeName={nodeName}
              deviceUuid={(node) => byNode.get(node)?.uuid}
            />
          </div>
        </div>
      ) : null}
    </PanelFrame>
  );
}
