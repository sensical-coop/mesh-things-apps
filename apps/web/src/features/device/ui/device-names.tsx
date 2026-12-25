import type { DeviceRead } from "@mtt/contracts";
import { Link } from "@tanstack/react-router";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { deviceTitle } from "@/features/device/model";
import { routes } from "@/router";

const NAMED = 2;

/** The first devices of a list by name, and how many more there are. For a table cell. */
export function DeviceNames({ devices }: { devices: Array<DeviceRead> }): ReactElement {
  const { formatMessage } = useIntl();
  return (
    // One line that keeps the count in a table, running text where the table shows its rows as cards.
    <span className="flex min-w-0 gap-1 text-text-secondary @max-[36rem]/table:block">
      <span className="truncate">
        {devices.slice(0, NAMED).map((device, index) => (
          <span key={device.uuid}>
            {index > 0 ? ", " : null}
            <Link
              to={routes.device}
              params={{ deviceUuid: device.uuid }}
              className="rounded-full outline-hidden hover:underline hover:underline-offset-2 focus-visible:ring-2 focus-visible:ring-border-focus-ring"
            >
              {deviceTitle(device)}
            </Link>
          </span>
        ))}
      </span>
      {devices.length > NAMED ? (
        <span className="shrink-0">
          {" "}
          {formatMessage(
            { id: "page.meshes.detail.attention.more", defaultMessage: "and {count, number} more" },
            { count: devices.length - NAMED },
          )}
        </span>
      ) : null}
    </span>
  );
}
