import {
  getMeasurementsListQueryOptions,
  getReadingsDevicesLatestRetrieveQueryOptions,
  getReadingsDevicesQualityRetrieveQueryOptions,
  getReadingsDevicesRetrieveQueryOptions,
  getReadingsDevicesTrafficRetrieveQueryOptions,
  getReadingsMeshesStatsRetrieveQueryOptions,
  getReadingsMeshesUptimeRetrieveQueryOptions,
} from "@mtt/contracts/api";

export const readingsRepository = {
  latest: getReadingsDevicesLatestRetrieveQueryOptions,
  quality: getReadingsDevicesQualityRetrieveQueryOptions,
  series: getReadingsDevicesRetrieveQueryOptions,
  meshStats: getReadingsMeshesStatsRetrieveQueryOptions,
  meshUptime: getReadingsMeshesUptimeRetrieveQueryOptions,
  deviceTraffic: getReadingsDevicesTrafficRetrieveQueryOptions,
  /** Grows only as devices report new telemetry, so pages share it for a while instead of asking every 30 s. */
  catalog: () => ({ ...getMeasurementsListQueryOptions(), staleTime: 5 * 60_000 }),
};
