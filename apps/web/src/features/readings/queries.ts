import type {
  DeviceQualityResponse,
  Point,
  ReadingsDevicesQualityRetrieveParams,
  ReadingsDevicesRetrieveParams,
  ReadingsResponse,
} from "@mtt/contracts";
import type { ErrorType } from "@mtt/contracts/runtime";
import { useQueries, useQuery } from "@tanstack/react-query";
import type { UseQueryResult } from "@tanstack/react-query";
import { useState } from "react";
import { REFRESH_MS } from "@/lib/refresh";
import { parseWindowMs } from "@/lib/time";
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
type SeriesChannel = { channel: string; payloadKind?: string };

type ChannelSeries = {
  points: Array<Point> | undefined;
  /** The bucket of `points`, which is not yet the one asked for while they are stale. */
  windowMs: number | null;
  /** When `points` arrived, in epoch ms: the now a relative range ends at. */
  loadedAt: number;
  isPending: boolean;
  /** The points are the previous range's, kept on screen while the new one loads. */
  isStale: boolean;
  error: ErrorType<unknown> | null;
};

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
  // useQueries starts an observer per key, so its placeholderData never sees the previous range's data.
  const [held, setHeld] = useState(
    new Map<string, { data: ReadingsResponse; window: string | undefined; loadedAt: number }>(),
  );
  const heldKey = (key: string) => `${deviceUuid}/${key}`;
  const loaded = keys.flatMap((key, i) => {
    const data = results[i]?.data;
    return data ? [[heldKey(key), { data, window: params.window, loadedAt: results[i]!.dataUpdatedAt }] as const] : [];
  });
  if (loaded.some(([key, { data }]) => held.get(key)?.data !== data)) {
    setHeld(new Map([...held, ...loaded]));
  }
  return (channel) => {
    const charted = channels.find((c) => c.channel === channel);
    const key = charted ? scopeKey(charted) : "";
    const result = charted ? results[keys.indexOf(key)] : undefined;
    const stale = result?.isPending ? held.get(heldKey(key)) : undefined;
    return {
      points: (result?.data ?? stale?.data)?.series.find((s) => s.channel === channel)?.points,
      windowMs: parseWindowMs((stale ? stale.window : params.window) ?? ""),
      loadedAt: stale?.loadedAt ?? result?.dataUpdatedAt ?? 0,
      isPending: Boolean(result?.isPending) && !stale,
      isStale: Boolean(stale),
      error: result?.error ?? null,
    };
  };
}
