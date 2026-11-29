import type { DeviceRead } from "@mtt/contracts";
import { isSilent } from "@mtt/domain/shared/silence";
import { Map, MapControls, MapMarker, MarkerContent } from "@mtt/ui/components/ui/map";
import { cx } from "@mtt/ui/utils/cx";
import type { ReactElement } from "react";
import { MapUnsupported } from "@/components/map-unsupported";
import { deviceLastSeen, deviceTitle } from "@/features/device/model";
import { FitToPoints } from "@/features/device/ui/map-fit";
import { DeviceMapLegend } from "@/features/device/ui/map-legend";
import { DeviceMapPin } from "@/features/device/ui/map-pin";
import { useFormatters } from "@/hooks/use-formatters";

export type FleetPoint = { device: DeviceRead; lng: number; lat: number };

/** Every positioned device of a mesh, live ones pulsing; hovering a pin says when it was last heard. */
export function FleetMap({ points, className }: { points: FleetPoint[]; className?: string }): ReactElement {
  const { formatLastSeen, toRelative } = useFormatters();

  return (
    <div className={cx("oa-arrive oa-squircle-inset relative overflow-hidden", className)}>
      <DeviceMapLegend />
      <Map center={[points[0]!.lng, points[0]!.lat]} zoom={12} unsupported={<MapUnsupported />} className="size-full">
        <MapControls showCompass />
        <FitToPoints points={points} padding={72} />
        {points.map(({ device, lng, lat }) => {
          const seen = deviceLastSeen(device);
          return (
            <MapMarker key={device.uuid} longitude={lng} latitude={lat}>
              <MarkerContent>
                <DeviceMapPin
                  isGateway={device.is_gateway}
                  label={`${deviceTitle(device)} · ${seen ? (toRelative(seen) ?? formatLastSeen(seen)) : formatLastSeen(null)}`}
                  deviceUuid={device.uuid}
                  pulse={!isSilent(seen, device.publish_interval_seconds)}
                />
              </MarkerContent>
            </MapMarker>
          );
        })}
      </Map>
    </div>
  );
}
