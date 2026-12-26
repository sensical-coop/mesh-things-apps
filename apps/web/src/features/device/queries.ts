import type {
  DeviceMeasurement,
  DeviceRead,
  DeviceTelemetryVariant,
  DevicesListParams,
  PaginatedDeviceReadList,
} from "@mtt/contracts";
import type { ErrorType } from "@mtt/contracts/runtime";
import { useQueries, useQuery } from "@tanstack/react-query";
import type { UseQueryResult } from "@tanstack/react-query";
import { keepWhileLoading } from "@/lib/keep-while-loading";
import { REFRESH_MS } from "@/lib/refresh";
import { deviceRepository } from "./repository";

export type DeviceQueryResult = UseQueryResult<DeviceRead, ErrorType<unknown>>;
export type DeviceMeasurementsQueryResult = UseQueryResult<Array<DeviceMeasurement>, ErrorType<unknown>>;
export type DeviceTelemetryVariantsQueryResult = UseQueryResult<Array<DeviceTelemetryVariant>, ErrorType<unknown>>;

/** The API answers a bare list only to a request without `limit`. */
function toPage(answer: PaginatedDeviceReadList): { count: number; results: Array<DeviceRead> } {
  return Array.isArray(answer) ? { count: answer.length, results: answer } : answer;
}

/** One page of the devices the viewer can read. The previous one stays while another loads. */
export function useDevicesPageQuery(params: DevicesListParams & { limit: number }) {
  const query = deviceRepository.list(params);
  return useQuery({
    ...query,
    select: toPage,
    placeholderData: keepWhileLoading(query.queryKey),
    refetchInterval: REFRESH_MS,
  });
}

export function useDeviceQuery(deviceUuid: string) {
  return useQuery({ ...deviceRepository.retrieve(deviceUuid), refetchInterval: REFRESH_MS });
}

/** The mesh of each device, by device id, for those that have loaded. One request per device. */
export function useDeviceMeshes(deviceUuids: ReadonlyArray<string>, enabled: boolean): Map<string, string> {
  const results = useQueries({ queries: deviceUuids.map((uuid) => ({ ...deviceRepository.retrieve(uuid), enabled })) });
  return new Map(results.flatMap(({ data }) => (data ? [[data.uuid, data.mesh_id]] : [])));
}

export function useDeviceMeasurementsQuery(deviceUuid: string, enabled = true) {
  return useQuery({ ...deviceRepository.measurements(deviceUuid), enabled });
}

/** Refreshed like the latest readings: each variant says when its module was last heard. */
export function useDeviceTelemetryVariantsQuery(deviceUuid: string) {
  return useQuery({ ...deviceRepository.telemetryVariants(deviceUuid), refetchInterval: REFRESH_MS });
}

/** Every telemetry variant any device has reported. One request names them all, where per-device lists would cost one each. */
export function useVariantCatalogQuery(enabled: boolean) {
  return useQuery({ ...deviceRepository.variantCatalog(), enabled, retry: false });
}
