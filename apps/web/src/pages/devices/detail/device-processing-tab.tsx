import type { DeviceMeasurement, DeviceRead } from "@mtt/contracts";
import { useState } from "react";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { DialogPresence } from "@/components/dialog-presence";
import { PanelFrame } from "@/components/panel-frame";
import { SkeletonRows } from "@/components/skeleton-rows";
import { StatusCopy } from "@/components/status-copy";
import type { DeviceMeasurementsQueryResult, DeviceTelemetryVariantsQueryResult } from "@/features/device/queries";
import { PostprocessingsPanel } from "@/features/postprocessing/ui/postprocessings-panel";
import { isChartableMeasurement, isDerivedMeasurement } from "@/lib/measurement";
import { ChannelDetail } from "./channel-detail";
import { COMPUTED_GROUP } from "./device-detail";
import { TelemetryVariantFrame } from "./telemetry-variant-frame";
import type { MeasurementGroup } from "./telemetry-variant-frame";
import type { DeviceChannels } from "./use-device-channels";

/** What the device sends and what is derived from it: variants with their ranges and alarms, then postprocessings. */
export function DeviceProcessingTab({
  device,
  channels,
  variants,
  seen,
  canEdit,
  canArchive,
  meshOwnerId,
}: {
  device: DeviceRead | undefined;
  channels: DeviceChannels;
  variants: DeviceTelemetryVariantsQueryResult;
  seen: DeviceMeasurementsQueryResult;
  canEdit: boolean;
  canArchive: boolean;
  meshOwnerId: string | undefined;
}): ReactElement {
  const { formatMessage } = useIntl();
  const [charted, setCharted] = useState<DeviceMeasurement | null>(null);
  const chartedView = charted ? channels.byChannel.get(charted.measurement_type.channel) : undefined;
  const seenRows = seen.data ?? [];
  // A variant whose only channels are quality diagnostics has nothing chartable to show, so it gets no rows.
  const groups: Array<MeasurementGroup> = [
    ...(variants.data ?? []).map((variant) => ({
      key: variant.id,
      variant,
      rows: seenRows.filter(
        (row) =>
          row.telemetry_variant_id === variant.telemetry_variant.id &&
          isChartableMeasurement(row.measurement_type) &&
          !isDerivedMeasurement(row.measurement_type),
      ),
    })),
    { key: COMPUTED_GROUP, variant: null, rows: seenRows.filter((row) => isDerivedMeasurement(row.measurement_type)) },
  ].filter((group) => group.rows.length > 0);
  return (
    <>
      {groups.length && !variants.isPending ? (
        groups.map((group) => (
          <TelemetryVariantFrame
            key={group.key}
            group={group}
            device={device}
            canEdit={canEdit}
            canArchive={canArchive}
            onViewChart={setCharted}
          />
        ))
      ) : (
        <PanelFrame
          title={formatMessage({ id: "page.devices.detail.variants.title", defaultMessage: "Telemetry variants" })}
        >
          {variants.isPending ? (
            <SkeletonRows rows={2} />
          ) : (
            <StatusCopy>
              {formatMessage({
                id: "page.devices.detail.variants.none",
                defaultMessage: "No telemetry variants discovered yet.",
              })}
            </StatusCopy>
          )}
        </PanelFrame>
      )}
      {device && meshOwnerId ? (
        <PostprocessingsPanel
          deviceUuid={device.uuid}
          meshOwnerId={meshOwnerId}
          measurements={seen.data ?? []}
          canEdit={canEdit}
        />
      ) : null}
      <DialogPresence>
        {chartedView && device ? (
          <ChannelDetail deviceUuid={device.uuid} view={chartedView} onClose={() => setCharted(null)} />
        ) : null}
      </DialogPresence>
    </>
  );
}
