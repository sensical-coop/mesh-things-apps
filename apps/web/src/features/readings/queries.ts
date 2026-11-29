import type {
  DeviceQualityResponse,
  ReadingsDevicesQualityRetrieveParams,
  ReadingsDevicesRetrieveParams,
} from "@mtt/contracts";
import type { ErrorType } from "@mtt/contracts/runtime";
import { type UseQueryResult, useQueries, useQuery } from "@tanstack/react-query";
import { readingsRepository } from "./repository";

export type ReadingsQualityQueryResult = UseQueryResult<DeviceQualityResponse, ErrorType<unknown>>;

export function useReadingsCatalogQuery() {
  return useQuery(readingsRepository.catalog());
}

export function useLatestReadingsQuery(deviceUuid: string) {
  return useQuery(readingsRepository.latest(deviceUuid));
}

export function useReadingsQualityQuery(deviceUuid: string, params?: ReadingsDevicesQualityRetrieveParams) {
  return useQuery(readingsRepository.quality(deviceUuid, params));
}

/** One series per channel, all sharing the same range, window and aggregation. */
export function useReadingsSeriesQueries(
  deviceUuid: string,
  channels: string[],
  params: Omit<ReadingsDevicesRetrieveParams, "channel">,
  enabled: boolean,
) {
  return useQueries({
    queries: channels.map((channel) => ({
      ...readingsRepository.series(deviceUuid, { channel, ...params }),
      enabled,
    })),
  });
}
