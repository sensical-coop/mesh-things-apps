import type { DeviceRead } from "@mtt/contracts";
import { cx } from "@mtt/ui/utils";
import { MapArc, MapMarker, MarkerContent } from "@mtt/ui/vendor/mapcn/map";
import type { MapClusterView } from "@mtt/ui/vendor/mapcn/map";
import type { FeatureCollection, Point } from "geojson";
import { useCallback, useMemo, useState } from "react";
import type { ReactElement } from "react";
import { useMapColors } from "@/components/map/map-colors";
import { deviceState, deviceTitle } from "@/features/device/model";
import { ClusteredDeviceMap } from "@/features/device/ui/clustered-device-map";
import { DeviceStatePin } from "@/features/device/ui/state-pin";
import { snrGrade } from "../model";
import type { LinkPair } from "../model";
import { SnrLegend } from "./snr-legend";

type LinkNodeProps = { node: number };
type Anchors = Map<number, [number, number]>;
const LINK_CURVATURE = 0.15;
// The default sort's order, by text: a link and the route hop over it keep the same endpoint order, so they bow alike.
const byText = (a: unknown, b: unknown) => {
  const [x, y] = [String(a), String(b)];
  return x < y ? -1 : x > y ? 1 : 0;
};

/**
 * The positioned nodes that heard each other, and those links coloured by signal. Nearby nodes merge
 * into counted bubbles and their links into one line per pair of places, thicker for more links;
 * links inside a bubble wait until it splits. A selected traceroute draws over it all.
 */
export function LinksMap({
  pairs,
  positions,
  byNode,
  route,
  limit,
  className,
}: {
  pairs: Array<LinkPair>;
  positions: Anchors;
  byNode: ReadonlyMap<number, DeviceRead>;
  route: Array<[number, number]> | null;
  /** The lowest SNR this mesh decodes, which its links are graded against. */
  limit: number;
  className: string;
}): ReactElement {
  const colors = useMapColors();
  const drawable = useMemo(
    () => pairs.filter((pair) => positions.has(pair.a) && positions.has(pair.b)),
    [pairs, positions],
  );
  // Only nodes with a link to draw: every device is on the fleet map already.
  const linked = useMemo(() => [...new Set(drawable.flatMap((pair) => [pair.a, pair.b]))], [drawable]);
  const nodes = useMemo<FeatureCollection<Point, LinkNodeProps>>(
    () => ({
      type: "FeatureCollection",
      features: linked.map((node) => ({
        type: "Feature",
        geometry: { type: "Point", coordinates: positions.get(node)! },
        properties: { node },
      })),
    }),
    [linked, positions],
  );
  const shown = useMemo(
    () => linked.map((node) => ({ lng: positions.get(node)![0], lat: positions.get(node)![1] })),
    [linked, positions],
  );

  // Where each node sits right now: its bubble's centre while clustered, else its own position.
  const [view, setView] = useState<{ anchors: Anchors; loose: Array<number> } | null>(null);
  const onSettle = useCallback(
    ({ clusters, points }: MapClusterView<LinkNodeProps>) => {
      const anchors: Anchors = new Map();
      for (const cluster of clusters) {
        for (const leaf of cluster.leaves) {
          anchors.set(leaf.properties.node, cluster.coordinates);
        }
      }
      const loose = points.map((point) => point.properties.node);
      for (const node of loose) {
        anchors.set(node, positions.get(node)!);
      }
      setView({ anchors, loose });
    },
    [positions],
  );
  const arcs = useMemo(() => {
    if (!view) {
      return [];
    }
    const merged = new Map<
      string,
      { id: string; from: [number, number]; to: [number, number]; links: number; snr: number }
    >();
    // A node in a tile not loaded (off screen) has no anchor yet: its own position keeps the link drawn.
    const anchor = (node: number) => view.anchors.get(node) ?? positions.get(node);
    for (const pair of drawable) {
      const [from, to] = [anchor(pair.a), anchor(pair.b)].sort(byText);
      if (!from || !to || (from[0] === to[0] && from[1] === to[1])) {
        continue;
      }
      const id = `${from.join()}|${to.join()}`;
      const prev = merged.get(id);
      merged.set(
        id,
        prev
          ? { ...prev, links: prev.links + 1, snr: Math.max(prev.snr, pair.snr) }
          : { id, from, to, links: 1, snr: pair.snr },
      );
    }
    return [...merged.values()].map(({ snr, ...arc }) => ({ ...arc, grade: snrGrade(snr, limit) }));
  }, [drawable, positions, view, limit]);
  // Each hop of the selection bows like its link underneath: same curvature, same endpoint order.
  const routeArcs = useMemo(
    () =>
      (route ?? []).slice(1).map((end, index) => {
        const [from, to] = [route![index]!, end].sort(byText);
        return { id: index, from: from!, to: to! };
      }),
    [route],
  );

  const stackDevices = (stack: Array<LinkNodeProps>) => stack.flatMap(({ node }) => byNode.get(node) ?? []);

  return (
    <ClusteredDeviceMap
      data={nodes}
      fit={shown}
      zoom={11}
      onSettle={onSettle}
      stackDevices={stackDevices}
      className={cx("@container", className)}
      under={
        <MapArc
          id="mesh-links"
          data={arcs}
          curvature={LINK_CURVATURE}
          paint={{
            "line-color": [
              "match",
              ["get", "grade"],
              "good",
              colors.signal.good,
              "fair",
              colors.signal.fair,
              colors.signal.weak,
            ],
            "line-width": ["interpolate", ["linear"], ["get", "links"], 1, 1.5, 12, 6],
            "line-opacity": 0.85,
          }}
          interactive={false}
        />
      }
    >
      {arcs.length ? <SnrLegend limit={limit} /> : null}
      {routeArcs.length ? (
        <>
          <MapArc
            id="traceroute-casing"
            data={routeArcs}
            curvature={LINK_CURVATURE}
            paint={{ "line-color": "#ffffff", "line-width": 9, "line-opacity": 0.9 }}
            interactive={false}
          />
          <MapArc
            id="traceroute"
            data={routeArcs}
            curvature={LINK_CURVATURE}
            paint={{ "line-color": colors.route, "line-width": 5, "line-opacity": 1 }}
            interactive={false}
          />
        </>
      ) : null}
      {(view?.loose ?? []).flatMap((node) => {
        const device = byNode.get(node);
        const position = positions.get(node);
        return device && position
          ? [
              <MapMarker key={device.uuid} longitude={position[0]} latitude={position[1]}>
                <MarkerContent>
                  <DeviceStatePin
                    label={deviceTitle(device)}
                    deviceUuid={device.uuid}
                    gateway={device.is_gateway}
                    state={deviceState(device)}
                  />
                </MarkerContent>
              </MapMarker>,
            ]
          : [];
      })}
    </ClusteredDeviceMap>
  );
}
