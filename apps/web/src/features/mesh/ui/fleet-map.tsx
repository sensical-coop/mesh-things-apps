import type { DeviceRead } from "@mtt/contracts";
import { MapMarker, MarkerContent } from "@mtt/ui/vendor/mapcn/map";
import type { MapClusterView } from "@mtt/ui/vendor/mapcn/map";
import type { FeatureCollection, Point } from "geojson";
import { useCallback, useMemo, useState } from "react";
import type { ReactElement, ReactNode } from "react";
import { deviceLastSeen, deviceTitle, isDeviceLive } from "@/features/device/model";
import { ClusteredDeviceMap } from "@/features/device/ui/clustered-device-map";
import { DeviceStatePin } from "@/features/device/ui/state-pin";
import { useFormatters } from "@/hooks/use-formatters";
import { useRelative } from "@/hooks/use-relative";

export type FleetPoint = { device: DeviceRead; lng: number; lat: number };
type FleetProps = { uuid: string };

function FleetPin({ device, now }: { device: DeviceRead; now: number | undefined }): ReactElement {
  const { formatWhen } = useFormatters();
  const heard = useRelative(deviceLastSeen(device)) ?? formatWhen(null);
  return (
    <DeviceStatePin
      label={`${deviceTitle(device)} · ${heard}`}
      deviceUuid={device.uuid}
      gateway={device.is_gateway}
      live={isDeviceLive(device, now)}
    />
  );
}

/**
 * Every positioned device of a mesh. Gateways never cluster: they are always drawn as square pins;
 * a node on its own is a pin, pulsing while live.
 */
export function FleetMap({
  points,
  now,
  controls,
  fitKey,
  className,
}: {
  points: Array<FleetPoint>;
  /** When the page's devices arrived, so pins agree with its filters; the clock when left out. */
  now?: number;
  /** Floats over the map's top-right corner, e.g. a filter. */
  controls?: ReactNode;
  /** A new one, e.g. another filter, redraws the map to fit its points; `controls` stay mounted. */
  fitKey?: string;
  className?: string;
}): ReactElement {
  const [loose, setLoose] = useState<ReadonlySet<string>>(new Set());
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
  const stackDevices = (stack: Array<FleetProps>) => {
    const uuids = new Set(stack.map(({ uuid }) => uuid));
    return points.filter(({ device }) => uuids.has(device.uuid)).map(({ device }) => device);
  };

  return (
    <ClusteredDeviceMap
      data={fleet}
      fit={points}
      zoom={12}
      onSettle={onSettle}
      stackDevices={stackDevices}
      controls={controls}
      fitKey={fitKey}
      className={className}
    >
      {points
        .filter(({ device }) => device.is_gateway || loose.has(device.uuid))
        .map(({ device, lng, lat }) => (
          <MapMarker key={device.uuid} longitude={lng} latitude={lat}>
            <MarkerContent>
              <FleetPin device={device} now={now} />
            </MarkerContent>
          </MapMarker>
        ))}
    </ClusteredDeviceMap>
  );
}
