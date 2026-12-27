import {
  getMeshesLinksListQueryOptions,
  getMeshesTraceroutesListQueryOptions,
  getReadingsDevicesTrafficRetrieveQueryOptions,
  getReadingsMeshesStatsRetrieveQueryOptions,
  getReadingsMeshesUptimeRetrieveQueryOptions,
} from "@mtt/contracts/api";

export const meshNetworkRepository = {
  meshStats: getReadingsMeshesStatsRetrieveQueryOptions,
  meshUptime: getReadingsMeshesUptimeRetrieveQueryOptions,
  deviceTraffic: getReadingsDevicesTrafficRetrieveQueryOptions,
  links: getMeshesLinksListQueryOptions,
  traceroutes: getMeshesTraceroutesListQueryOptions,
};
