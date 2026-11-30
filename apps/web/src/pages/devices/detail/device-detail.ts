import type { LatestReading, MeasurementTypeRead } from "@mtt/contracts";

export type NamesByChannel = Map<string, MeasurementTypeRead>;

export type LatestKpiGroup = { key: string; title: string; readings: LatestReading[] };
export type ChartChannelGroup = { key: string; title: string; channels: string[] };

/** The one dashboard section for every blueprint output, whatever variant it came from. */
export const COMPUTED_GROUP = "computed";

/** The dashboard section of one telemetry variant, which the detected-modules strip scrolls to. */
export function moduleAnchorId(variantId: string): string {
  return `module-${variantId}`;
}
