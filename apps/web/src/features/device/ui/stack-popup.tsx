import type { DeviceRead } from "@mtt/contracts";
import { MapPopup } from "@mtt/ui/vendor/mapcn/map";
import { Link } from "@tanstack/react-router";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { deviceTitle, isDeviceLive } from "@/features/device/model";
import { LiveLabel } from "@/features/device/ui/live-label";
import { routes } from "@/router";

/** Devices that share one position on a map, which no zoom can pull apart, listed with a link to each. */
export function DeviceStackPopup({
  lng,
  lat,
  devices,
  onClose,
}: {
  lng: number;
  lat: number;
  devices: Array<DeviceRead>;
  onClose: () => void;
}): ReactElement {
  const { formatMessage } = useIntl();
  return (
    <MapPopup longitude={lng} latitude={lat} onClose={onClose} closeButton offset={12}>
      <div className="flex min-w-56 flex-col gap-2">
        <p className="pe-5 text-caption-1-medium text-text-tertiary">
          {formatMessage(
            {
              id: "feature.device.mapStack",
              defaultMessage: "{count,plural,one{# device at this spot} other{# devices at this spot}}",
            },
            { count: devices.length },
          )}
        </p>
        <ul className="-ms-1 flex max-h-56 flex-col overflow-y-auto pe-2">
          {devices.map((device) => (
            <li key={device.uuid}>
              <Link
                to={routes.device}
                params={{ deviceUuid: device.uuid }}
                className="flex items-center justify-between gap-3 rounded-md px-1 py-1.5 hover:bg-background-secondary-default"
              >
                <span className="min-w-0 truncate text-body-medium text-text-primary">{deviceTitle(device)}</span>
                <LiveLabel live={isDeviceLive(device)} />
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </MapPopup>
  );
}
