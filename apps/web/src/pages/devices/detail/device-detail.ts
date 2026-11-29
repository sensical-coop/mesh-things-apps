import type { LatestReading, MeasurementTypeRead } from "@mtt/contracts";

export type NamesByChannel = Map<string, MeasurementTypeRead>;

export type LatestKpiGroup = { key: string; title: string; readings: LatestReading[] };
export type ChartChannelGroup = { key: string; title: string; channels: string[] };

export function chartAnchorId(channel: string): string {
  return `chart-${channel}`;
}
