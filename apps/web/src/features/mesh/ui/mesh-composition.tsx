import type { DeviceRead } from "@mtt/contracts";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { ShareDonut } from "@/components/charts/share-donut";
import { PanelFrame } from "@/components/panel-frame";
import { StatusCopy } from "@/components/status-copy";
import { deviceShares } from "../model";

/** What the fleet is made of: hardware, firmware and modem preset, as each device last reported them. */
export function MeshComposition({ devices }: { devices: Array<DeviceRead> }): ReactElement {
  const { formatMessage } = useIntl();
  const unit = formatMessage({ id: "page.meshes.detail.composition.unit", defaultMessage: "devices" });
  const panels = [
    {
      field: "hardware_type",
      title: formatMessage({ id: "page.meshes.detail.composition.hardware", defaultMessage: "Hardware" }),
    },
    {
      field: "firmware_version",
      title: formatMessage({ id: "page.meshes.detail.composition.firmware", defaultMessage: "Firmware" }),
    },
    {
      field: "modem_preset",
      title: formatMessage({ id: "page.meshes.detail.composition.preset", defaultMessage: "Modem preset" }),
    },
  ] as const;

  return (
    <div className="grid gap-3 @4xl/page:grid-cols-3">
      {panels.map(({ field, title }) => {
        const { slices, total } = deviceShares(devices, field);
        return (
          <PanelFrame
            key={field}
            title={title}
            description={formatMessage(
              {
                id: "page.meshes.detail.composition.reported",
                defaultMessage: "Reported by {count, number} of {total, plural, one {# device} other {# devices}}.",
              },
              { count: total, total: devices.length },
            )}
          >
            {total ? (
              <ShareDonut label={title} unit={unit} slices={slices} total={total} />
            ) : (
              <StatusCopy>
                {formatMessage({
                  id: "page.meshes.detail.composition.none",
                  defaultMessage: "No device has reported it yet.",
                })}
              </StatusCopy>
            )}
          </PanelFrame>
        );
      })}
    </div>
  );
}
