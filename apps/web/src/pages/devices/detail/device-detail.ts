import type { DeviceTelemetryVariant, LatestReading, MeasurementTypeRead } from "@mtt/contracts";
import { isSilent } from "@mtt/domain/shared/silence";
import type { RemixiconComponentType } from "@remixicon/react";
import type { ValueLimits } from "@/components/series/value-limits";
import { asNumber } from "@/lib/format";

export type NamesByChannel = Map<string, MeasurementTypeRead>;

/** The window of the quality KPIs: the last 24 hours. */
export const QUALITY_START = "-24h";

/** What every part of the page shows for one channel. */
export type ChannelView = {
  channel: string;
  label: string;
  /** With its unit; `undefined` while the latest readings load. */
  value: string | undefined;
  unit: string;
  icon: RemixiconComponentType;
  limits: ValueLimits;
  computed: boolean;
  /** The channel's family, so its charts share one request. */
  payloadKind: string | undefined;
  reading: LatestReading | undefined;
  lastSeen: string | undefined;
};

export type ChannelGroup = {
  key: string;
  title: string;
  variant: DeviceTelemetryVariant | undefined;
  channels: Array<ChannelView>;
};

/** The one dashboard section for every blueprint output, whatever variant it came from. */
export const COMPUTED_GROUP = "computed";

/** The telemetry variant the blueprint outputs are filed under. */
const DERIVED_PAYLOAD_KIND = "computed:derived";

/**
 * Channels grouped by the telemetry variant that carries them, in order of first appearance; the blueprint
 * outputs, which belong to no variant of the device's own, come last.
 */
export function groupChannels(
  channels: Array<ChannelView>,
  variantIdByChannel: Map<string, string>,
  variants: Array<DeviceTelemetryVariant>,
  copy: { computed: string; other: string },
): Array<ChannelGroup> {
  const groups = new Map<string, ChannelGroup>();
  for (const view of channels) {
    const variantId = variantIdByChannel.get(view.channel) ?? "";
    const key = view.computed ? COMPUTED_GROUP : variantId || "other";
    let group = groups.get(key);
    if (!group) {
      const variant = variants.find((row) =>
        view.computed
          ? row.telemetry_variant.payload_kind === DERIVED_PAYLOAD_KIND
          : row.telemetry_variant.id === variantId,
      );
      const title = view.computed
        ? copy.computed
        : (variant?.telemetry_variant.name ?? variant?.telemetry_variant.payload_kind ?? copy.other);
      group = { key, title, variant, channels: [] };
      groups.set(key, group);
    }
    group.channels.push(view);
  }
  const all = [...groups.values()];
  return [
    ...all.filter((group) => group.key !== COMPUTED_GROUP),
    ...all.filter((group) => group.key === COMPUTED_GROUP),
  ];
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
