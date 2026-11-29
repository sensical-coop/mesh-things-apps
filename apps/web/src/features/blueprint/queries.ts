import { useQuery } from "@tanstack/react-query";
import { blueprintRepository } from "./repository";

export function useBlueprintsQuery() {
  return useQuery(blueprintRepository.list());
}

export function useBlueprintQuery(blueprintId: string) {
  return useQuery(blueprintRepository.retrieve(blueprintId));
}

export function useBlueprintVersionsQuery(blueprintId: string) {
  return useQuery(blueprintRepository.versions(blueprintId));
}
