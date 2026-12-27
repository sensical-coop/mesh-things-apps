import type { DeviceRead } from "@mtt/contracts";
import { cx } from "@mtt/ui/utils";
import { Button } from "@mtt/ui/vendor/boardui/base/buttons/button";
import { RiMapPinLine } from "@remixicon/react";
import { useMemo, useState } from "react";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { PanelFrame } from "@/components/panel-frame";
import { SkeletonBlock } from "@/components/skeleton-block";
import { StatusCopy } from "@/components/status-copy";
import { useMeshDevicesQuery } from "@/features/mesh/queries";
import { deviceNeighbours, LINK_WINDOWS, nodePositions, pairLinks, routeCoordinates } from "../model";
import { useDeviceLinksQuery, useDeviceTrafficQuery } from "../queries";
import { useNodeName } from "../use-node-name";
import { useSnrLimit } from "../use-snr-limit";
import { useStatsRange } from "../use-stats-range";
import { GatewaySnrPanel } from "./gateway-snr-panel";
import { LinksMap } from "./links-map";
import { NeighbourList } from "./neighbour-list";

/**
 * Nodes this device hears and nodes that hear it over the range, on a map beside the list, and how strongly each
 * gateway heard it over time. Without a map, the list is a narrow column beside that chart.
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
  const limit = useSnrLimit(device);
  const [range] = useStatsRange();
  const [selected, setSelected] = useState<number | null>(null);
  const links = useDeviceLinksQuery(device, range);
  const traffic = useDeviceTrafficQuery(device, range);
  const meshDevices = useMeshDevicesQuery(device.mesh_id);
  const devices = useMemo(() => meshDevices.data ?? [], [meshDevices.data]);
  const byNode = useMemo(() => new Map(devices.map((d) => [d.node_id, d])), [devices]);
  const positions = useMemo(() => nodePositions(devices), [devices]);
  const pairs = useMemo(() => pairLinks(links.data ?? []), [links.data]);
  const neighbours = useMemo(() => deviceNeighbours(links.data ?? [], device.node_id), [links.data, device.node_id]);
  const nodeName = useNodeName(byNode);
  const located = positions.has(device.node_id);
  const mappable = located && pairs.some((pair) => positions.has(pair.a) && positions.has(pair.b));
  const locate = !located && neighbours.length > 0;
  const route = selected == null ? null : routeCoordinates([device.node_id, selected], positions);
  // Links are kept by the day, so a shorter range than that still shows a whole one.
  const description =
    LINK_WINDOWS[range] === range
      ? undefined
      : formatMessage({ id: "page.devices.detail.links.daily", defaultMessage: "Covers the last 24 hours." });

  return (
    <div className="grid gap-3 @4xl/page:grid-cols-3">
      <PanelFrame
        className={mappable ? "@4xl/page:col-span-3" : undefined}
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
        {links.isPending ? <SkeletonBlock className="h-64" /> : null}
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
              <LinksMap
                pairs={pairs}
                positions={positions}
                byNode={byNode}
                route={route}
                limit={limit}
                className="h-128"
              />
            ) : null}
            <div
              className={cx("-mx-3.5 min-h-0 overflow-y-auto px-3.5", mappable ? "max-h-128" : "@4xl/page:max-h-96")}
            >
              <NeighbourList
                neighbours={neighbours}
                limit={limit}
                selected={selected}
                onSelect={(node) => setSelected((current) => (current === node ? null : node))}
                nodeName={nodeName}
                deviceUuid={(node) => byNode.get(node)?.uuid}
              />
            </div>
          </div>
        ) : null}
      </PanelFrame>
      {traffic.data && (traffic.data.packets > 0 || neighbours.length > 0) ? (
        <div
          className={cx(
            "grid transition-opacity aria-busy:opacity-60",
            mappable ? "@4xl/page:col-span-3" : "@4xl/page:col-span-2",
          )}
          aria-busy={traffic.isPlaceholderData}
        >
          <GatewaySnrPanel device={device} traffic={traffic.data} />
        </div>
      ) : null}
    </div>
  );
}
