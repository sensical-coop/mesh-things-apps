import type { DeviceRead, MeshesListParams } from "@mtt/contracts";
import { useQueries, useQuery } from "@tanstack/react-query";
import { deviceListRefreshMs } from "@/lib/refresh";
import { meshRepository } from "./repository";

// Stands in for a mesh id that isn't known yet; the query stays disabled until it is.
const NIL_MESH = "00000000-0000-4000-8000-000000000000";

export function useMeshesQuery(params?: MeshesListParams, enabled = true) {
  return useQuery({ ...meshRepository.list(params), enabled });
}

export function useMeshQuery(meshId: string | undefined) {
  return useQuery({ ...meshRepository.retrieve(meshId ?? NIL_MESH), enabled: Boolean(meshId) });
}

/** `refresh` keeps the list current while it is open; a form that only picks from it doesn't need that. */
export function useMeshDevicesQuery(meshId: string | undefined, { refresh = false }: { refresh?: boolean } = {}) {
  return useQuery({
    ...meshRepository.devices(meshId ?? NIL_MESH),
    enabled: Boolean(meshId),
    refetchInterval: (query) => refresh && deviceListRefreshMs(query.state.data?.length ?? 0),
  });
}

/** The devices of several meshes, one request each, in the order of `meshIds`. */
export function useFleetsQueries(meshIds: Array<string>) {
  return useQueries({
    queries: meshIds.map((meshId) => ({
      ...meshRepository.devices(meshId),
      refetchInterval: (query: { state: { data?: Array<unknown> } }) =>
        deviceListRefreshMs(query.state.data?.length ?? 0),
    })),
  });
}

/** The devices of several meshes, as far as they have loaded. One request per mesh. */
export function useDevicesOfMeshes(meshIds: ReadonlyArray<string>): Array<DeviceRead> {
  const results = useQueries({ queries: meshIds.map((meshId) => meshRepository.devices(meshId)) });
  return results.flatMap((result) => result.data ?? []);
}
