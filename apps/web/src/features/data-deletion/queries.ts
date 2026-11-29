import type { DataDeletionsListParams } from "@mtt/contracts";
import { useQuery } from "@tanstack/react-query";
import { dataDeletionRepository } from "./repository";

export function useDataDeletionsQuery(params?: DataDeletionsListParams) {
  return useQuery(dataDeletionRepository.list(params));
}
