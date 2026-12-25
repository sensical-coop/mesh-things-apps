import type { DataDeletionsListParams } from "@mtt/contracts";
import { useQuery } from "@tanstack/react-query";
import { dataDeletionRepository } from "./repository";

/** Only superusers may ask. */
export function useDataDeletionsQuery(params?: DataDeletionsListParams, enabled = true) {
  return useQuery({ ...dataDeletionRepository.list(params), enabled });
}
