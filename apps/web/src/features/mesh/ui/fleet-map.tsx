import type { DeviceRead } from "@mtt/contracts";
import { cx } from "@mtt/ui/utils/cx";
import { Map, MapClusterLayer, MapControls, MapMarker, MarkerContent } from "@mtt/ui/vendor/mapcn/map";
import type { MapClusterView } from "@mtt/ui/vendor/mapcn/map";
import type { Feature, FeatureCollection, Point } from "geojson";
import { useCallback, useMemo, useState } from "react";
import type { ReactElement, ReactNode } from "react";
import { MapUnsupported } from "@/components/map-unsupported";
import { FitToPoints } from "@/components/map/map-fit";
import { DeviceMapLegend } from "@/components/map/map-legend";
import { DeviceStatePin } from "@/components/map/state-pin";
import { deviceLastSeen, deviceTitle, isDeviceLive } from "@/features/device/model";
import { DeviceStackPopup } from "@/features/device/ui/stack-popup";
import { useFormatters } from "@/hooks/use-formatters";
import { tokenColor } from "@/lib/token-color";

export type FleetPoint = { device: DeviceRead; lng: number; lat: number };
type FleetProps = { uuid: string };

/**
 * Every positioned device of a mesh. Nearby nodes merge into counted bubbles on the canvas, so
 * hundreds stay readable; a node on its own is a pin, pulsing while live. Gateways never cluster:
 * they are always drawn as square pins.
 */
export function FleetMap({
  points,
  controls,
  className,
}: {
  points: Array<FleetPoint>;
  /** Floats over the map's top-right corner, e.g. a filter. */
  controls?: ReactNode;
  className?: string;
}): ReactElement {
  const { formatLastSeen, toRelative } = useFormatters();
  const [loose, setLoose] = useState<ReadonlySet<string>>(new Set());
  const [stack, setStack] = useState<{ lng: number; lat: number; uuids: Array<string> } | null>(null);
  const heard = (device: DeviceRead) => {
    const seen = deviceLastSeen(device);
    return seen ? (toRelative(seen) ?? formatLastSeen(seen)) : formatLastSeen(null);
  };

  // MapLibre paints concrete colours, not CSS variables.
  const clusterColor = useMemo(() => tokenColor("--color-neutral-500", "#737373"), []);
  const fleet = useMemo<FeatureCollection<Point, FleetProps>>(
    () => ({
      type: "FeatureCollection",
      features: points
        .filter(({ device }) => !device.is_gateway)
        .map(({ device, lng, lat }) => ({
          type: "Feature",
          geometry: { type: "Point", coordinates: [lng, lat] },
          properties: { uuid: device.uuid },
        })),
    }),
    [points],
  );
  const onSettle = useCallback(
    (view: MapClusterView<FleetProps>) => setLoose(new Set(view.points.map((point) => point.properties.uuid))),
    [],
  );
  // Devices that report the same (often privacy-rounded) position never split, however far one zooms.
  const onStackClick = useCallback(
    (features: Array<Feature<Point, FleetProps>>, [lng, lat]: [number, number]) =>
      setStack({ lng, lat, uuids: features.map((feature) => feature.properties.uuid) }),
    [],
  );
  const stackUuids = new Set(stack?.uuids);
  const stacked = points.filter(({ device }) => stackUuids.has(device.uuid)).map(({ device }) => device);

  return (
    <div className={cx("oa-arrive oa-squircle-inset relative overflow-hidden", className)}>
      <DeviceMapLegend />
      {controls ? <div className="absolute top-3 right-3 z-10">{controls}</div> : null}
      <Map center={[points[0]!.lng, points[0]!.lat]} zoom={12} unsupported={<MapUnsupported />} className="size-full">
        <MapControls showCompass />
        <FitToPoints points={points} padding={72} />
        <MapClusterLayer<FleetProps>
          data={fleet}
          clusterRadius={60}
          clusterColors={[clusterColor, clusterColor, clusterColor]}
          clusterThresholds={[50, 200]}
          drawPoints={false}
          onSettle={onSettle}
          onStackClick={onStackClick}
        />
        {points
          .filter(({ device }) => device.is_gateway || loose.has(device.uuid))
          .map(({ device, lng, lat }) => (
            <MapMarker key={device.uuid} longitude={lng} latitude={lat}>
              <MarkerContent>
                <DeviceStatePin
                  label={`${deviceTitle(device)} · ${heard(device)}`}
                  deviceUuid={device.uuid}
                  gateway={device.is_gateway}
                  live={isDeviceLive(device)}
                />
              </MarkerContent>
            </MapMarker>
          ))}
        {stack && stacked.length ? (
          <DeviceStackPopup lng={stack.lng} lat={stack.lat} devices={stacked} onClose={() => setStack(null)} />
        ) : null}
      </Map>
    </div>
  );
}
