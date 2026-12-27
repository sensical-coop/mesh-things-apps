import { useQuery } from "@tanstack/react-query";
import { archiveRepository } from "./repository";

export function useArchiveManifestQuery(meshId: string | undefined) {
  return useQuery({
    ...archiveRepository.manifest(meshId ?? ""),
    enabled: meshId != null,
    // A 404 on one's own mesh means the instance runs no archive; asking again won't help.
    retry: false,
  });
}
