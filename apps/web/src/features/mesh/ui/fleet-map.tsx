import type { DeviceRead } from "@mtt/contracts";
import { isSilent } from "@mtt/domain/shared/silence";
import {
  Map,
  MapClusterLayer,
  type MapClusterLayerProps,
  MapControls,
  MapMarker,
  MapPopup,
  MarkerContent,
} from "@mtt/ui/components/ui/map";
import { cx } from "@mtt/ui/utils/cx";
import type { Feature, FeatureCollection, Point } from "geojson";
import { type ReactElement, useCallback, useMemo, useState } from "react";
import { useIntl } from "react-intl";
import { MapUnsupported } from "@/components/map-unsupported";
import { RouterButtonLink } from "@/components/router-button-link";
import { deviceLastSeen, deviceTitle } from "@/features/device/model";
import { FitToPoints } from "@/features/device/ui/map-fit";
import { DeviceMapLegend } from "@/features/device/ui/map-legend";
import { DeviceSilentBadge } from "@/features/device/ui/silent-badge";
import { tokenColor } from "@/features/mesh-network/token-color";
import { useFormatters } from "@/hooks/use-formatters";
import { routes } from "@/router";
import { FleetGatewayPin } from "./fleet-gateway-pin";

export type FleetPoint = { device: DeviceRead; lng: number; lat: number };
type NodeProps = { uuid: string; live: boolean };

const isLive = (device: DeviceRead) => !isSilent(deviceLastSeen(device), device.publish_interval_seconds);

/**
 * Every positioned device of a mesh. Nodes cluster on the canvas, so hundreds stay readable;
 * gateways are few and are the infrastructure, so they stay pins on top. Colour says live or silent.
 */
export function FleetMap({ points, className }: { points: FleetPoint[]; className?: string }): ReactElement {
  const { formatMessage } = useIntl();
  const { formatLastSeen, toRelative } = useFormatters();
  const [selected, setSelected] = useState<string | null>(null);
  const heard = (device: DeviceRead) => {
    const seen = deviceLastSeen(device);
    return seen ? (toRelative(seen) ?? formatLastSeen(seen)) : formatLastSeen(null);
  };

  // MapLibre paints concrete colours, not CSS variables.
  const colors = useMemo(
    () => ({
      live: tokenColor("--oa-primary", "#ff495f"),
      silent: tokenColor("--color-foreground-icon-tertiary", "#a3a3a3"),
      cluster: tokenColor("--color-neutral-500", "#737373"),
    }),
    [],
  );
  const pointColor = useMemo<MapClusterLayerProps["pointColor"]>(
    () => ["case", ["get", "live"], colors.live, colors.silent],
    [colors],
  );
  const nodes = useMemo<FeatureCollection<Point, NodeProps>>(
    () => ({
      type: "FeatureCollection",
      features: points
        .filter(({ device }) => !device.is_gateway)
        .map(({ device, lng, lat }) => ({
          type: "Feature",
          geometry: { type: "Point", coordinates: [lng, lat] },
          properties: { uuid: device.uuid, live: isLive(device) },
        })),
    }),
    [points],
  );
  const onPointClick = useCallback((feature: Feature<Point, NodeProps>) => setSelected(feature.properties.uuid), []);
  const picked = selected ? points.find(({ device }) => device.uuid === selected) : undefined;

  return (
    <div className={cx("oa-arrive oa-squircle-inset relative overflow-hidden", className)}>
      <DeviceMapLegend />
      <Map center={[points[0]!.lng, points[0]!.lat]} zoom={12} unsupported={<MapUnsupported />} className="size-full">
        <MapControls showCompass />
        <FitToPoints points={points} padding={72} />
        <MapClusterLayer<NodeProps>
          data={nodes}
          clusterRadius={44}
          clusterColors={[colors.cluster, colors.cluster, colors.cluster]}
          clusterThresholds={[50, 200]}
          pointColor={pointColor}
          onPointClick={onPointClick}
        />
        {points
          .filter(({ device }) => device.is_gateway)
          .map(({ device, lng, lat }) => (
            <MapMarker key={device.uuid} longitude={lng} latitude={lat}>
              <MarkerContent>
                <FleetGatewayPin
                  label={`${deviceTitle(device)} · ${heard(device)}`}
                  deviceUuid={device.uuid}
                  live={isLive(device)}
                />
              </MarkerContent>
            </MapMarker>
          ))}
        {picked ? (
          <MapPopup longitude={picked.lng} latitude={picked.lat} onClose={() => setSelected(null)} closeButton offset={12}>
            <div className="flex min-w-44 flex-col gap-2 pe-4">
              <p className="text-body-medium text-text-primary">{deviceTitle(picked.device)}</p>
              <div className="flex items-center gap-2">
                <DeviceSilentBadge device={picked.device} />
                <span className="text-caption-1-regular text-text-tertiary">{heard(picked.device)}</span>
              </div>
              <RouterButtonLink to={routes.device} params={{ deviceUuid: picked.device.uuid }} size="xs" variant="secondary">
                {formatMessage({ id: "page.devices.list.open", defaultMessage: "Open" })}
              </RouterButtonLink>
            </div>
          </MapPopup>
        ) : null}
      </Map>
    </div>
  );
}
