import type { DeviceMeasurement, MeasurementTypeRead, TelemetryVariantRead } from "@mtt/contracts";
import { isChartableMeasurement } from "../../lib/measurement.ts";
import { variantTitle } from "../device/model.ts";

export type AlarmMeasurement = Pick<DeviceMeasurement, "id" | "telemetry_variant_id" | "effective_detectors"> & {
  measurement_type: Pick<MeasurementTypeRead, "channel" | "origin" | "display_name">;
};
export type AlarmChannel = { key: string; channel: string; label: string; detectors: Array<string> };
export type AlarmVariantGroup = { key: string; title: string | undefined; channels: Array<AlarmChannel> };

/** Groups keep the order the API lists the variants in; `title` is undefined for a variant missing from the catalog. */
export function alarmVariantGroups(
  measurements: ReadonlyArray<AlarmMeasurement>,
  variants: ReadonlyArray<Pick<TelemetryVariantRead, "id" | "name" | "payload_kind">>,
  measurementName: (channel: string, displayName?: string | null) => string,
): Array<AlarmVariantGroup> {
  const variantById = new Map(variants.map((variant) => [variant.id, variant]));
  const groups = new Map<string, AlarmVariantGroup>();
  for (const row of measurements) {
    if (!isChartableMeasurement(row.measurement_type)) {
      continue;
    }
    let group = groups.get(row.telemetry_variant_id);
    if (!group) {
      const variant = variantById.get(row.telemetry_variant_id);
      group = { key: row.telemetry_variant_id, title: variant && variantTitle(variant), channels: [] };
      groups.set(row.telemetry_variant_id, group);
    }
    const label = measurementName(row.measurement_type.channel, row.measurement_type.display_name);
    group.channels.push({
      key: row.id,
      channel: row.measurement_type.channel,
      label,
      detectors: row.effective_detectors,
    });
  }
  return [...groups.values()];
}
