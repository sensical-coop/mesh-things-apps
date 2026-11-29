import { useQuery } from "@tanstack/react-query";
import { pollInterval } from "./model";
import { exportRepository } from "./repository";

/** Keeps polling while any download is still being built. */
export function useExportsQuery() {
  return useQuery({
    ...exportRepository.list(),
    refetchInterval: (query) => pollInterval(query.state.data),
  });
}
