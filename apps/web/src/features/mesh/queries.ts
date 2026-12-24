import type { DeviceRead, MeshesListParams } from "@mtt/contracts";
import { useQueries, useQuery } from "@tanstack/react-query";
import { meshRepository } from "./repository";

// Stands in for a mesh id that isn't known yet; the query stays disabled until it is.
const NIL_MESH = "00000000-0000-4000-8000-000000000000";

export function useMeshesQuery(params?: MeshesListParams, enabled = true) {
  return useQuery({ ...meshRepository.list(params), enabled });
}

export function useMeshQuery(meshId: string | undefined) {
  return useQuery({ ...meshRepository.retrieve(meshId ?? NIL_MESH), enabled: Boolean(meshId) });
}

export function useMeshDevicesQuery(meshId: string | undefined) {
  return useQuery({ ...meshRepository.devices(meshId ?? NIL_MESH), enabled: Boolean(meshId) });
}

/** The devices of several meshes, as far as they have loaded. One request per mesh. */
export function useDevicesOfMeshes(meshIds: ReadonlyArray<string>): Array<DeviceRead> {
  const results = useQueries({ queries: meshIds.map((meshId) => meshRepository.devices(meshId)) });
  return results.flatMap((result) => result.data ?? []);
}
