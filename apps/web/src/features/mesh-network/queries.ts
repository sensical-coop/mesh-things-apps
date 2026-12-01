import { useQuery } from "@tanstack/react-query";
import { meshRepository } from "@/features/mesh/repository";
import { readingsRepository } from "@/features/readings/repository";
import type { MeshStatsRange } from "./model";
import { LINK_WINDOWS } from "./model";

/** How often the network figures refresh while a tab is open. */
const REFRESH_MS = 60_000;

/** One query for the Traffic tab, the Topology tab and the overview KPIs, so they share cached figures. */
export function useMeshStatsQuery(meshId: string, range: MeshStatsRange) {
  return useQuery({ ...readingsRepository.meshStats(meshId, { range }), refetchInterval: REFRESH_MS });
}

export function useMeshLinksQuery(meshId: string, range: MeshStatsRange) {
  return useQuery({ ...meshRepository.links(meshId, { since: LINK_WINDOWS[range] }), refetchInterval: REFRESH_MS });
}

export function useMeshTraceroutesQuery(meshId: string, limit: number) {
  return useQuery({ ...meshRepository.traceroutes(meshId, { limit }), refetchInterval: REFRESH_MS });
}
