import type { MeshesListParams } from "@mtt/contracts";
import { useQuery, useQueryClient } from "@tanstack/react-query";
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

/** Refetches a mesh's device list after a device changes. */
export function useRefreshMeshDevices(): (meshId: string) => Promise<void> {
  const queryClient = useQueryClient();
  return (meshId) => queryClient.invalidateQueries({ queryKey: meshRepository.devicesKey(meshId) });
}
