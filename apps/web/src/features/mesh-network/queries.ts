import { useQueries, useQuery } from "@tanstack/react-query";
import { meshRepository } from "@/features/mesh/repository";
import { readingsRepository } from "@/features/readings/repository";
import { keepWhileLoading } from "@/lib/keep-while-loading";
import { REFRESH_MS } from "@/lib/refresh";
import type { MeshStatsRange } from "./model";
import { LINK_WINDOWS } from "./model";

/** One query for the Traffic tab, the Topology tab and the overview KPIs, so they share cached figures. */
export function useMeshStatsQuery(meshId: string, range: MeshStatsRange) {
  const query = readingsRepository.meshStats(meshId, { range });
  return useQuery({ ...query, placeholderData: keepWhileLoading(query.queryKey), refetchInterval: REFRESH_MS });
}

/** The last day of several meshes, one request each, shared with their own pages. */
export function useMeshesStatsQueries(meshIds: Array<string>) {
  return useQueries({
    queries: meshIds.map((meshId) => ({
      ...readingsRepository.meshStats(meshId, { range: "24h" }),
      refetchInterval: REFRESH_MS,
    })),
  });
}

export function useMeshLinksQuery(meshId: string, range: MeshStatsRange) {
  const query = meshRepository.links(meshId, { since: LINK_WINDOWS[range] });
  return useQuery({ ...query, placeholderData: keepWhileLoading(query.queryKey), refetchInterval: REFRESH_MS });
}

export function useMeshTraceroutesQuery(meshId: string, limit: number) {
  return useQuery({ ...meshRepository.traceroutes(meshId, { limit }), refetchInterval: REFRESH_MS });
}
