import type {
  DeviceQualityResponse,
  Point,
  ReadingsDevicesQualityRetrieveParams,
  ReadingsDevicesRetrieveParams,
} from "@mtt/contracts";
import type { ErrorType } from "@mtt/contracts/runtime";
import { useQueries, useQuery } from "@tanstack/react-query";
import type { UseQueryResult } from "@tanstack/react-query";
import { REFRESH_MS } from "@/lib/refresh";
import { readingsRepository } from "./repository";

export type ReadingsQualityQueryResult = UseQueryResult<DeviceQualityResponse, ErrorType<unknown>>;

export function useReadingsCatalogQuery() {
  return useQuery(readingsRepository.catalog());
}

export function useLatestReadingsQuery(deviceUuid: string) {
  return useQuery({ ...readingsRepository.latest(deviceUuid), refetchInterval: REFRESH_MS });
}

export function useReadingsQualityQuery(deviceUuid: string, params?: ReadingsDevicesQualityRetrieveParams) {
  return useQuery(readingsRepository.quality(deviceUuid, params));
}

/** A charted channel and, when the catalog knows it, the payload kind it belongs to. */
export type SeriesChannel = { channel: string; payloadKind?: string };

export type ChannelSeries = { points: Array<Point> | undefined; isPending: boolean; error: ErrorType<unknown> | null };

const scopeKey = ({ channel, payloadKind }: SeriesChannel) =>
  payloadKind ? `kind:${payloadKind}` : `channel:${channel}`;

/**
 * Series for charted channels, all sharing the same range, window and aggregation. A channel with a known
 * payload kind is read with its whole family, so the charts of one family share one request (and its cache
 * with the chart dialog); a channel without one is read alone. Returns the series of a channel.
 */
export function useReadingsSeriesQueries(
  deviceUuid: string,
  channels: Array<SeriesChannel>,
  params: Omit<ReadingsDevicesRetrieveParams, "channel" | "payload_kind">,
  enabled: boolean,
): (channel: string) => ChannelSeries {
  const scopes = new Map(
    channels.map((c) => [scopeKey(c), c.payloadKind ? { payload_kind: c.payloadKind } : { channel: c.channel }]),
  );
  const keys = [...scopes.keys()];
  const results = useQueries({
    queries: [...scopes.values()].map((scope) => ({
      ...readingsRepository.series(deviceUuid, { ...scope, ...params }),
      enabled,
    })),
  });
  return (channel) => {
    const charted = channels.find((c) => c.channel === channel);
    const result = charted ? results[keys.indexOf(scopeKey(charted))] : undefined;
    return {
      points: result?.data?.series.find((s) => s.channel === channel)?.points,
      isPending: result?.isPending ?? false,
      error: result?.error ?? null,
    };
  };
}
