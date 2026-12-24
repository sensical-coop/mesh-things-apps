import type { DeviceRead } from "@mtt/contracts";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { ShareDonut } from "@/components/charts/share-donut";
import { PanelFrame } from "@/components/panel-frame";
import { SkeletonRows } from "@/components/skeleton-rows";
import { SkeletonText } from "@/components/skeleton-text";
import { StatusCopy } from "@/components/status-copy";
import { deviceShares } from "../model";

/** What the fleet is made of: hardware, firmware and modem preset, as each device last reported them. */
export function MeshComposition({ devices }: { devices: Array<DeviceRead> | undefined }): ReactElement {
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
        const { slices, total } = deviceShares(devices ?? [], field);
        return (
          <PanelFrame
            key={field}
            title={title}
            description={
              devices ? (
                formatMessage(
                  {
                    id: "page.meshes.detail.composition.reported",
                    defaultMessage: "Reported by {count, number} of {total, plural, one {# device} other {# devices}}.",
                  },
                  { count: total, total: devices.length },
                )
              ) : (
                <SkeletonText className="w-40" />
              )
            }
          >
            {!devices ? (
              // The donut and its legend.
              <div className="@container" aria-hidden>
                <div className="flex flex-col items-center gap-6 @sm:flex-row @lg:gap-8">
                  <div className="flex size-36 shrink-0 overflow-hidden rounded-full opacity-50 @lg:size-48">
                    <div className="oa-skeleton-bar flex-1" />
                  </div>
                  <div className="w-full min-w-0">
                    <SkeletonRows />
                  </div>
                </div>
              </div>
            ) : total ? (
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
