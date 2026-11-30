import type { DeviceRead } from "@mtt/contracts";
import {
  Map,
  MapClusterLayer,
  type MapClusterView,
  MapControls,
  MapMarker,
  MarkerContent,
} from "@mtt/ui/components/ui/map";
import { cx } from "@mtt/ui/utils/cx";
import type { Feature, FeatureCollection, Point } from "geojson";
import { type ReactElement, useCallback, useMemo, useState } from "react";
import { MapUnsupported } from "@/components/map-unsupported";
import { deviceLastSeen, deviceTitle, isDeviceLive } from "@/features/device/model";
import { FitToPoints } from "@/features/device/ui/map-fit";
import { DeviceMapLegend } from "@/features/device/ui/map-legend";
import { DeviceStackPopup } from "@/features/device/ui/stack-popup";
import { DeviceStatePin } from "@/features/device/ui/state-pin";
import { tokenColor } from "@/features/mesh-network/token-color";
import { useFormatters } from "@/hooks/use-formatters";

export type FleetPoint = { device: DeviceRead; lng: number; lat: number };
type FleetProps = { uuid: string };

/**
 * Every positioned device of a mesh, clustered on the canvas so hundreds stay readable and each
 * bubble counts every device under it. Colour says live or silent; a dark ring marks a gateway.
 */
export function FleetMap({ points, className }: { points: FleetPoint[]; className?: string }): ReactElement {
  const { formatLastSeen, toRelative } = useFormatters();
  const [loose, setLoose] = useState<ReadonlySet<string>>(new Set());
  const [stack, setStack] = useState<{ lng: number; lat: number; uuids: string[] } | null>(null);
  const heard = (device: DeviceRead) => {
    const seen = deviceLastSeen(device);
    return seen ? (toRelative(seen) ?? formatLastSeen(seen)) : formatLastSeen(null);
  };

  // MapLibre paints concrete colours, not CSS variables.
  const clusterColor = useMemo(() => tokenColor("--color-neutral-500", "#737373"), []);
  const fleet = useMemo<FeatureCollection<Point, FleetProps>>(
    () => ({
      type: "FeatureCollection",
      features: points.map(({ device, lng, lat }) => ({
        type: "Feature",
        geometry: { type: "Point", coordinates: [lng, lat] },
        properties: { uuid: device.uuid, live: isLive(device), gateway: device.is_gateway },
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
    (features: Feature<Point, FleetProps>[], [lng, lat]: [number, number]) =>
      setStack({ lng, lat, uuids: features.map((feature) => feature.properties.uuid) }),
    [],
  );
  const stacked = stack ? points.filter(({ device }) => stack.uuids.includes(device.uuid)).map(({ device }) => device) : [];

  return (
    <div className={cx("oa-arrive oa-squircle-inset relative overflow-hidden", className)}>
      <DeviceMapLegend />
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
        {picked && pickedDevices.length ? (
          <MapPopup longitude={picked.lng} latitude={picked.lat} onClose={() => setPicked(null)} closeButton offset={12}>
            {single ? (
              <div className="flex min-w-44 flex-col gap-2 pe-4">
                <p className="text-body-medium text-text-primary">{deviceTitle(single)}</p>
                <div className="flex items-center gap-2">
                  <DeviceKindBadge isGateway={single.is_gateway} />
                  <DeviceSilentBadge device={single} />
                </div>
                <span className="text-caption-1-regular text-text-tertiary">{heard(single)}</span>
                <RouterButtonLink to={routes.device} params={{ deviceUuid: single.uuid }} size="xs" variant="secondary">
                  {formatMessage({ id: "page.devices.list.open", defaultMessage: "Open" })}
                </RouterButtonLink>
              </div>
            ) : (
              <div className="flex min-w-56 flex-col gap-2">
                <p className="pe-5 text-caption-1-medium text-text-tertiary">
                  {formatMessage(
                    {
                      id: "page.meshes.detail.fleet.stack",
                      defaultMessage: "{count,plural,one{# device at this spot} other{# devices at this spot}}",
                    },
                    { count: pickedDevices.length },
                  )}
                </p>
                <ul className="-ms-1 flex max-h-56 flex-col overflow-y-auto pe-2">
                  {pickedDevices.map((device) => (
                    <li key={device.uuid}>
                      <Link
                        to={routes.device}
                        params={{ deviceUuid: device.uuid }}
                        className="flex items-center justify-between gap-3 rounded-md px-1 py-1.5 hover:bg-background-secondary-default"
                      >
                        <span className="min-w-0 truncate text-body-medium text-text-primary">{deviceTitle(device)}</span>
                        <DeviceSilentBadge device={device} />
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </MapPopup>
        ) : null}
      </Map>
    </div>
  );
}
