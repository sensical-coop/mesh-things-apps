import { useQuery } from "@tanstack/react-query";
import { sinkRepository } from "./repository";

export function useSinksQuery() {
  return useQuery(sinkRepository.list());
}
