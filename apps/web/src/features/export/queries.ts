import { useQuery } from "@tanstack/react-query";
import { pollInterval } from "./model";
import { exportRepository } from "./repository";

/** `inBackground` keeps following an export while the tab is hidden, to tell when it ends. */
export function useExportsQuery({ inBackground = false }: { inBackground?: boolean } = {}) {
  return useQuery({
    ...exportRepository.list(),
    refetchInterval: (query) => pollInterval(query.state.data),
    refetchIntervalInBackground: inBackground,
  });
}

export function useMeshExportsQuery(meshId: string) {
  return useQuery({
    ...exportRepository.meshList(meshId),
    refetchInterval: (query) => pollInterval(query.state.data),
  });
}
