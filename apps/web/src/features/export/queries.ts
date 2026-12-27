import { useQuery } from "@tanstack/react-query";
import { pollInterval } from "./model";
import { exportRepository } from "./repository";

export function useExportsQuery() {
  return useQuery({
    ...exportRepository.list(),
    refetchInterval: (query) => pollInterval(query.state.data),
  });
}

export function useMeshExportsQuery(meshId: string) {
  return useQuery({
    ...exportRepository.meshList(meshId),
    refetchInterval: (query) => pollInterval(query.state.data),
  });
}
