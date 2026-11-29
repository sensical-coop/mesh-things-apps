import { useQuery } from "@tanstack/react-query";
import { sourceRepository } from "./repository";

export function useSourcesQuery(enabled = true) {
  return useQuery({ ...sourceRepository.list(), enabled });
}

/** Key of the sources list, for refreshing it after a source changes. */
export function sourcesQueryKey() {
  return sourceRepository.listKey();
}
