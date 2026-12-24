import type { DeviceMeasurement, LatestReading } from "@mtt/contracts";
import { formatUnit } from "@mtt/domain/measurement/unit";
import { useState } from "react";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { kpiIconFor } from "@/components/kpi/kpi-icon";
import { PanelFrame } from "@/components/panel-frame";
import { SkeletonRows } from "@/components/skeleton-rows";
import { StatusCopy } from "@/components/status-copy";
import type {
  DeviceMeasurementsQueryResult,
  DeviceQueryResult,
  DeviceTelemetryVariantsQueryResult,
} from "@/features/device/queries";
import { PostprocessingsPanel } from "@/features/postprocessing/ui/postprocessings-panel";
import { useFormatters } from "@/hooks/use-formatters";
import { useMeasurementName } from "@/hooks/use-measurement-name";
import { channelShortName, isChartableMeasurement, isDerivedMeasurement } from "@/lib/measurement";
import { ChannelDetail } from "./channel-detail";
import { TelemetryVariantFrame } from "./telemetry-variant-frame";
import type { MeasurementGroup } from "./telemetry-variant-frame";
import { useChartControls } from "./use-chart-controls";

/** What the device sends and what is derived from it: variants with their ranges and alarms, then postprocessings. */
export function DeviceProcessingTab({
  device,
  variants,
  seen,
  canEdit,
  canArchive,
  meshOwnerId,
  latest,
}: {
  device: DeviceQueryResult;
  variants: DeviceTelemetryVariantsQueryResult;
  seen: DeviceMeasurementsQueryResult;
  canEdit: boolean;
  canArchive: boolean;
  meshOwnerId: string | undefined;
  /** The device's latest reading per channel, for the chart dialog's headline value. */
  latest: Array<LatestReading>;
}): ReactElement {
  const { formatMessage } = useIntl();
  const { formatValue, formatWhen } = useFormatters();
  const measurementName = useMeasurementName();
  const { range, resolution, agg } = useChartControls();
  // The channel whose chart dialog is open.
  const [charted, setCharted] = useState<DeviceMeasurement | null>(null);
  const chartedReading = charted
    ? latest.find((reading) => reading.channel === charted.measurement_type.channel)
    : undefined;
  const chartedUnit = formatUnit(chartedReading?.unit ?? charted?.measurement_type.native_unit);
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
    { key: "computed", variant: null, rows: seenRows.filter((row) => isDerivedMeasurement(row.measurement_type)) },
  ].filter((group) => group.rows.length > 0);
  return (
    <>
      {groups.length && !variants.isPending ? (
        groups.map((group) => (
          <TelemetryVariantFrame
            key={group.key}
            group={group}
            device={device.data}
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
      {device.data && meshOwnerId ? (
        <PostprocessingsPanel
          deviceUuid={device.data.uuid}
          meshOwnerId={meshOwnerId}
          measurements={seen.data ?? []}
          canEdit={canEdit}
        />
      ) : null}
      {charted && device.data ? (
        <ChannelDetail
          deviceUuid={device.data.uuid}
          channel={charted.measurement_type.channel}
          payloadKind={charted.measurement_type.payload_kind}
          label={measurementName(charted.measurement_type.channel, charted.measurement_type.display_name)}
          value={
            chartedReading
              ? `${formatValue(chartedReading.value)}${chartedUnit ? ` ${chartedUnit}` : ""}`
              : formatValue(null)
          }
          hint={chartedReading ? formatWhen(chartedReading.time) : undefined}
          unit={chartedUnit}
          limits={{ min: charted.valid_min ?? null, max: charted.valid_max ?? null }}
          icon={kpiIconFor(
            `${chartedReading?.field_name ?? channelShortName(charted.measurement_type.channel)} ${charted.measurement_type.channel}`,
          )}
          computed={isDerivedMeasurement(charted.measurement_type)}
          seed={{ range, resolution, agg }}
          onClose={() => setCharted(null)}
        />
      ) : null}
    </>
  );
}
