import type { DeviceRead } from "@mtt/contracts";
import { Map, MapControls, MapMarker, MapRoute, MarkerContent } from "@mtt/ui/vendor/mapcn/map";
import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { MapUnsupported } from "@/components/map-unsupported";
import { FitToPoints } from "@/components/map/map-fit";
import { PanelFrame } from "@/components/panel-frame";
import { deviceTitle } from "@/features/device/model";
import { DeviceMapPin } from "@/features/device/ui/map-pin";
import { readingsRepository } from "@/features/readings/repository";
import { tokenColor } from "@/lib/token-color";
import { positionTrack } from "../model";
import { useStatsRange } from "./stats-range-bar";

/** Where a device reported itself over the range, as a track ending at its latest position; nothing if it never did. */
export function DeviceTrackFrame({ device }: { device: DeviceRead }): ReactElement | null {
  const { formatMessage } = useIntl();
  const [range] = useStatsRange();
  const positions = useQuery(
    readingsRepository.series(device.uuid, { payload_kind: "device:position", start: `-${range}` }),
  );
  const track = useMemo(() => {
    const series = positions.data?.series ?? [];
    const channel = (name: string) => series.find((s) => s.channel === `position.${name}`)?.points ?? [];
    return positionTrack(channel("latitude"), channel("longitude"));
  }, [positions.data]);
  const last = track.at(-1);
  // Most sensor nodes have no GPS: a frame that only says so is noise.
  if (!last) {
    return null;
  }

  return (
    <PanelFrame
      title={formatMessage({ id: "page.devices.detail.track.title", defaultMessage: "Location history" })}
      description={formatMessage(
        {
          id: "page.devices.detail.track.description",
          defaultMessage: "{count, plural, one {# position} other {# positions}} reported in this range.",
        },
        { count: track.length },
      )}
      flush
    >
      <div className="oa-arrive oa-squircle-inset relative h-80 overflow-hidden">
        <Map center={last} zoom={12} unsupported={<MapUnsupported />} className="size-full">
          <MapControls />
          <FitToPoints points={track.map(([lng, lat]) => ({ lng, lat }))} />
          {track.length > 1 ? (
            <MapRoute
              id="track"
              coordinates={track}
              color={tokenColor("--oa-primary", "#ff495f")}
              width={3}
              interactive={false}
            />
          ) : null}
          <MapMarker longitude={last[0]} latitude={last[1]}>
            <MarkerContent>
              <DeviceMapPin isGateway={device.is_gateway} label={deviceTitle(device)} />
            </MarkerContent>
          </MapMarker>
        </Map>
      </div>
    </PanelFrame>
  );
}
