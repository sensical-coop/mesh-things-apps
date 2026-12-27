import type { DeviceRead } from "@mtt/contracts";
import { cx } from "@mtt/ui/utils";
import { Map, MapClusterLayer, MapControls } from "@mtt/ui/vendor/mapcn/map";
import type { MapClusterView } from "@mtt/ui/vendor/mapcn/map";
import type { Feature, FeatureCollection, GeoJsonProperties, Point } from "geojson";
import { useCallback, useState } from "react";
import type { ReactElement, ReactNode } from "react";
import { MapUnsupported } from "@/components/map-unsupported";
import { useMapColors } from "@/components/map/map-colors";
import { FitToPoints } from "@/components/map/map-fit";
import { DeviceMapLegend } from "@/features/device/ui/map-legend";
import { DeviceStackPopup } from "./stack-popup";

/**
 * A map of devices whose nearby points merge into counted bubbles. Points that sit on one spot never
 * split, so clicking such a bubble lists `stackDevices` of its points in a popup.
 */
export function ClusteredDeviceMap<P extends NonNullable<GeoJsonProperties>>({
  data,
  fit,
  zoom,
  onSettle,
  stackDevices,
  controls,
  fitKey,
  className,
  under,
  children,
}: {
  data: FeatureCollection<Point, P>;
  /** Where the map opens and what it frames. */
  fit: Array<{ lng: number; lat: number }>;
  zoom: number;
  onSettle: (view: MapClusterView<P>) => void;
  stackDevices: (properties: Array<P>) => Array<DeviceRead>;
  /** Floats over the map's top-right corner, e.g. a filter. */
  controls?: ReactNode;
  /** A new one redraws the map to fit its points; `controls` stay mounted. */
  fitKey?: string;
  className?: string;
  /** Layers that sit under the bubbles. */
  under?: ReactNode;
  /** Layers and markers above the bubbles. */
  children?: ReactNode;
}): ReactElement {
  const { cluster } = useMapColors();
  const [stack, setStack] = useState<{ lng: number; lat: number; properties: Array<P> } | null>(null);
  const onStackClick = useCallback(
    (features: Array<Feature<Point, P>>, [lng, lat]: [number, number]) =>
      setStack({ lng, lat, properties: features.map((feature) => feature.properties) }),
    [],
  );
  const stacked = stack ? stackDevices(stack.properties) : [];
  const first = fit[0];

  return (
    <div className={cx("oa-arrive oa-squircle-inset relative overflow-hidden", className)}>
      <DeviceMapLegend controls={controls} />
      <Map
        key={fitKey}
        center={first ? [first.lng, first.lat] : [0, 0]}
        zoom={zoom}
        unsupported={<MapUnsupported />}
        className="size-full"
      >
        <MapControls showCompass />
        <FitToPoints points={fit} padding={72} />
        {under}
        <MapClusterLayer<P>
          data={data}
          clusterRadius={60}
          clusterColors={[cluster, cluster, cluster]}
          clusterThresholds={[50, 200]}
          drawPoints={false}
          onSettle={onSettle}
          onStackClick={onStackClick}
        />
        {children}
        {stack && stacked.length ? (
          <DeviceStackPopup lng={stack.lng} lat={stack.lat} devices={stacked} onClose={() => setStack(null)} />
        ) : null}
      </Map>
    </div>
  );
}
