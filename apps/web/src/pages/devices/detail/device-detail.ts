import type { LatestReading, MeasurementTypeRead } from "@mtt/contracts";
import { isSilent } from "@mtt/domain/shared/silence";
import type { ValueLimits } from "@/components/series/value-limits";
import { asNumber } from "@/lib/format";

export type NamesByChannel = Map<string, MeasurementTypeRead>;

export type LatestKpiGroup = { key: string; title: string; readings: Array<LatestReading> };
export type ChartChannelGroup = { key: string; title: string; channels: Array<string> };

/** The one dashboard section for every blueprint output, whatever variant it came from. */
export const COMPUTED_GROUP = "computed";

/** The dashboard section of one telemetry variant, which the detected-modules strip scrolls to. */
export function moduleAnchorId(variantId: string): string {
  return `module-${variantId}`;
}

/** What is wrong with a channel's latest reading. */
export type ReadingStatus = "none" | "stale" | "outOfRange";

/**
 * Whether a channel's latest reading can be trusted; null when nothing is wrong. An old reading is called old
 * rather than out of range: what it says about now is nothing. Without a known interval no reading is old.
 */
export function readingStatus(
  reading: Pick<LatestReading, "value" | "time"> | undefined,
  { min, max }: ValueLimits,
  intervalSeconds: number | null | undefined,
  now: number,
): ReadingStatus | null {
  if (!reading) {
    return "none";
  }
  if (intervalSeconds != null && isSilent(reading.time, intervalSeconds, now)) {
    return "stale";
  }
  const value = asNumber(reading.value);
  return value !== null && ((min !== null && value < min) || (max !== null && value > max)) ? "outOfRange" : null;
}
