import type { DeviceRead, MeshesListParams } from "@mtt/contracts";
import { useQueries, useQuery } from "@tanstack/react-query";
import { deviceListRefreshMs, SLOW_REFRESH_MS } from "@/lib/refresh";
import { meshRepository } from "./repository";

export function useMeshesQuery(params?: MeshesListParams, enabled = true) {
  return useQuery({ ...meshRepository.list(params), enabled });
}

export function useMeshQuery(meshId: string | undefined) {
  return useQuery({ ...meshRepository.retrieve(meshId ?? ""), enabled: Boolean(meshId) });
}

/** `refresh` keeps the list current while it is open; a form that only picks from it doesn't need that. */
export function useMeshDevicesQuery(meshId: string | undefined, { refresh = false }: { refresh?: boolean } = {}) {
  return useQuery({
    ...meshRepository.devices(meshId ?? ""),
    enabled: Boolean(meshId),
    refetchInterval: (query) => refresh && deviceListRefreshMs(query.state.data?.length ?? 0),
  });
}

/** The devices of all the caller's own meshes in one request, kept current while `watching` and slowly otherwise. */
export function useOwnDevicesQuery(enabled: boolean, watching: boolean) {
  return useQuery({
    ...meshRepository.ownDevices(),
    enabled,
    refetchInterval: (query) =>
      watching ? deviceListRefreshMs(query.state.data?.devices.length ?? 0) : SLOW_REFRESH_MS,
  });
}

/** The devices of several meshes, as far as they have loaded. One request per mesh. */
export function useDevicesOfMeshes(meshIds: ReadonlyArray<string>): Array<DeviceRead> {
  const results = useQueries({ queries: meshIds.map((meshId) => meshRepository.devices(meshId)) });
  return results.flatMap((result) => result.data ?? []);
}

/** The broker login of a mesh's gateways: a 404 until someone creates it. */
export function useGatewayBrokerQuery(meshId: string) {
  return useQuery(meshRepository.gatewayBroker(meshId));
}

/** The broker login every gateway shares, on an instance that gives none to each mesh. */
export function useSharedGatewayBrokerQuery(enabled: boolean) {
  return useQuery({ ...meshRepository.sharedGatewayBroker(), enabled });
}
