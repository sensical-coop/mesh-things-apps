import type { DeviceRead } from "@mtt/contracts";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { useFormatters } from "@/hooks/use-formatters";

/** The Meshtastic firmware a device last reported, for a table cell; a dash while it has reported none. */
export function DeviceFirmwareCell({
  device,
}: {
  device: Pick<DeviceRead, "firmware_version" | "firmware_seen_at">;
}): ReactElement {
  const { formatMessage } = useIntl();
  const { formatWhen } = useFormatters();
  return device.firmware_version ? (
    <span
      className="font-mono text-caption-1-regular whitespace-nowrap text-text-secondary"
      title={
        device.firmware_seen_at
          ? formatMessage(
              { id: "page.devices.detail.identity.firmwareSeen", defaultMessage: "Reported {when}" },
              { when: formatWhen(device.firmware_seen_at) },
            )
          : undefined
      }
    >
      {device.firmware_version}
    </span>
  ) : (
    <span
      className="text-text-tertiary"
      title={formatMessage({
        id: "page.devices.detail.identity.noFirmwareHint",
        defaultMessage: "Only a device with its own MQTT uplink and map reports sends it.",
      })}
    >
      {formatMessage({ id: "common.format.emDash", defaultMessage: "—" })}
    </span>
  );
}
