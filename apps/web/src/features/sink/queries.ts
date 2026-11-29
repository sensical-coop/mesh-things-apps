import { useQuery } from "@tanstack/react-query";
import { sinkRepository } from "./repository";

export function useSinksQuery() {
  return useQuery(sinkRepository.list());
}

/** Key of the sinks list, for refreshing it after a sink changes. */
export function sinksQueryKey() {
  return sinkRepository.listKey();
}
