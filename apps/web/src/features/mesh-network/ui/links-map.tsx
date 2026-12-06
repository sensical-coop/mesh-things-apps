import type { DeviceRead } from "@mtt/contracts";
import { cx } from "@mtt/ui/utils/cx";
import { Map, MapArc, MapClusterLayer, MapControls, MapMarker, MarkerContent } from "@mtt/ui/vendor/mapcn/map";
import type { MapClusterView } from "@mtt/ui/vendor/mapcn/map";
import type { Feature, FeatureCollection, Point } from "geojson";
import { useCallback, useMemo, useState } from "react";
import type { ReactElement } from "react";
import { MapUnsupported } from "@/components/map-unsupported";
import { FitToPoints } from "@/components/map/map-fit";
import { DeviceMapLegend } from "@/components/map/map-legend";
import { DeviceStatePin } from "@/components/map/state-pin";
import { deviceTitle, isDeviceLive } from "@/features/device/model";
import { DeviceStackPopup } from "@/features/device/ui/stack-popup";
import { tokenColor } from "@/lib/token-color";
import { snrStrength } from "../model";
import type { LinkPair } from "../model";

type LinkNodeProps = { node: number };
type Anchors = globalThis.Map<number, [number, number]>;
const LINK_CURVATURE = 0.15;
// The default sort's order, by text: a link and the route hop over it keep the same endpoint order, so they bow alike.
const byText = (a: unknown, b: unknown) => {
  const [x, y] = [String(a), String(b)];
  return x < y ? -1 : x > y ? 1 : 0;
};

/**
 * The positioned nodes that heard each other, and those links weighted by SNR. Nearby nodes merge
 * into counted bubbles and their links into one line per pair of places, thicker for more links;
 * links inside a bubble wait until it splits. A selected traceroute draws over it all.
 */
export function LinksMap({
  pairs,
  positions,
  devices,
  route,
  className,
}: {
  pairs: Array<LinkPair>;
  positions: Anchors;
  devices: Array<DeviceRead>;
  route: Array<[number, number]> | null;
  className?: string;
}): ReactElement {
  // Links take the accent; a selected traceroute stands out in cyan over a light casing.
  const colors = useMemo(
    () => ({
      accent: tokenColor("--oa-primary", "#ff495f"),
      route: tokenColor("--color-cyan-500", "#06b6d4"),
      cluster: tokenColor("--color-neutral-500", "#737373"),
    }),
    [],
  );
  const byNode = useMemo(() => new globalThis.Map(devices.map((device) => [device.node_id, device])), [devices]);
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
      const anchors: Anchors = new globalThis.Map();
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
    const merged = new globalThis.Map<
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
    return [...merged.values()].map(({ snr, ...arc }) => ({ ...arc, strength: snrStrength(snr) }));
  }, [drawable, positions, view]);
  // Each hop of the selection bows like its link underneath: same curvature, same endpoint order.
  const routeArcs = useMemo(
    () =>
      (route ?? []).slice(1).map((end, index) => {
        const [from, to] = [route![index]!, end].sort(byText);
        return { id: index, from: from!, to: to! };
      }),
    [route],
  );

  const [stack, setStack] = useState<{ lng: number; lat: number; nodes: Array<number> } | null>(null);
  const onStackClick = useCallback(
    (features: Array<Feature<Point, LinkNodeProps>>, [lng, lat]: [number, number]) =>
      setStack({ lng, lat, nodes: features.map((feature) => feature.properties.node) }),
    [],
  );
  const stacked = stack ? stack.nodes.flatMap((node) => byNode.get(node) ?? []) : [];

  return (
    <div className={cx("oa-arrive oa-squircle-inset relative overflow-hidden", className ?? "h-96")}>
      <DeviceMapLegend />
      <Map
        center={shown.length ? [shown[0]!.lng, shown[0]!.lat] : [0, 0]}
        zoom={11}
        unsupported={<MapUnsupported />}
        className="size-full"
      >
        <MapControls showCompass />
        <FitToPoints points={shown} padding={72} />
        <MapArc
          id="mesh-links"
          data={arcs}
          curvature={LINK_CURVATURE}
          paint={{
            "line-color": colors.accent,
            "line-width": ["interpolate", ["linear"], ["get", "links"], 1, 1.5, 12, 6],
            "line-opacity": ["interpolate", ["linear"], ["get", "strength"], 0, 0.3, 1, 0.9],
          }}
          interactive={false}
        />
        <MapClusterLayer<LinkNodeProps>
          data={nodes}
          clusterRadius={60}
          clusterColors={[colors.cluster, colors.cluster, colors.cluster]}
          clusterThresholds={[50, 200]}
          drawPoints={false}
          onSettle={onSettle}
          onStackClick={onStackClick}
        />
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
                      live={isDeviceLive(device)}
                    />
                  </MarkerContent>
                </MapMarker>,
              ]
            : [];
        })}
        {stack && stacked.length ? (
          <DeviceStackPopup lng={stack.lng} lat={stack.lat} devices={stacked} onClose={() => setStack(null)} />
        ) : null}
      </Map>
    </div>
  );
}
