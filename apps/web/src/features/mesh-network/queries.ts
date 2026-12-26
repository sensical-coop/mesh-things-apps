import { useQuery } from "@tanstack/react-query";
import { meshRepository } from "@/features/mesh/repository";
import { readingsRepository } from "@/features/readings/repository";
import { keepWhileLoading } from "@/lib/keep-while-loading";
import { REFRESH_MS, SLOW_REFRESH_MS } from "@/lib/refresh";
import type { MeshStatsRange } from "./model";
import { LINK_WINDOWS } from "./model";

/** One query for the Traffic tab, the Topology tab and the overview KPIs, so they share cached figures. */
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
