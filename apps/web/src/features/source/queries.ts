import { useQuery } from "@tanstack/react-query";
import { sourceRepository } from "./repository";

export function useSourcesQuery(enabled = true) {
  return useQuery({ ...sourceRepository.list(), enabled });
}
