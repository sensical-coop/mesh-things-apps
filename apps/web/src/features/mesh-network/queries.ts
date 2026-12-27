import type { DeviceRead } from "@mtt/contracts";
import { useQuery } from "@tanstack/react-query";
import { meshRepository } from "@/features/mesh/repository";
import { readingsRepository } from "@/features/readings/repository";
import { keepWhileLoading } from "@/lib/keep-while-loading";
import { REFRESH_MS, SLOW_REFRESH_MS } from "@/lib/refresh";
import type { MeshStatsRange } from "./model";
import { LINK_WINDOWS } from "./model";

/** Shared by the Traffic tab, the Topology tab and the overview KPIs: for one range they read the same cached figures. */
export function useMeshStatsQuery(meshId: string, range: MeshStatsRange) {
  const query = readingsRepository.meshStats(meshId, { range });
  return useQuery({ ...query, placeholderData: keepWhileLoading(query.queryKey), refetchInterval: REFRESH_MS });
}

/** How much of each of the last 90 days the mesh was heard. */
export function useMeshUptimeQuery(meshId: string) {
  return useQuery({ ...readingsRepository.meshUptime(meshId), refetchInterval: SLOW_REFRESH_MS });
}

export function useMeshLinksQuery(meshId: string, range: MeshStatsRange) {
  const query = meshRepository.links(meshId, { since: LINK_WINDOWS[range] });
  return useQuery({ ...query, placeholderData: keepWhileLoading(query.queryKey), refetchInterval: REFRESH_MS });
}

export function useMeshTraceroutesQuery(meshId: string, limit: number) {
  return useQuery({ ...meshRepository.traceroutes(meshId, { limit }), refetchInterval: REFRESH_MS });
}

/** The links this device is on, over the same window as the mesh's. */
export function useDeviceLinksQuery(device: DeviceRead, range: MeshStatsRange) {
  return useQuery(
    meshRepository.links(device.mesh_id, { since: LINK_WINDOWS[range], node_id: String(device.node_id) }),
  );
}

export function useDeviceTrafficQuery(device: DeviceRead, range: MeshStatsRange) {
  const query = readingsRepository.deviceTraffic(device.uuid, { range });
  return useQuery({ ...query, placeholderData: keepWhileLoading(query.queryKey) });
}

export function useDevicePositionsQuery(device: DeviceRead, range: MeshStatsRange) {
  return useQuery(readingsRepository.series(device.uuid, { payload_kind: "device:position", start: `-${range}` }));
}
