import { useQuery } from "@tanstack/react-query";
import { apiKeyRepository } from "./repository";

export function useApiKeysQuery() {
  return useQuery(apiKeyRepository.list());
}
