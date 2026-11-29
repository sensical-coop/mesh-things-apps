import { useQuery } from "@tanstack/react-query";
import { archiveRepository } from "./repository";

// Stands in for a mesh id that isn't known yet; the query stays disabled until it is.
const NIL_MESH = "00000000-0000-4000-8000-000000000000";

export function useArchiveManifestQuery(meshId: string | undefined) {
  return useQuery({
    ...archiveRepository.manifest(meshId ?? NIL_MESH),
    enabled: meshId != null,
    // A 404 on one's own mesh means the instance runs no archive; asking again won't help.
    retry: false,
  });
}
