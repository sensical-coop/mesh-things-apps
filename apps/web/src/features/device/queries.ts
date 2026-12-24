import type { DeviceMeasurement, DeviceRead, DeviceTelemetryVariant, DevicesListParams } from "@mtt/contracts";
import type { ErrorType } from "@mtt/contracts/runtime";
import { useQuery } from "@tanstack/react-query";
import type { UseQueryResult } from "@tanstack/react-query";
import { deviceListRefreshMs, REFRESH_MS } from "@/lib/refresh";
import { deviceRepository } from "./repository";

export type DeviceQueryResult = UseQueryResult<DeviceRead, ErrorType<unknown>>;
export type DeviceMeasurementsQueryResult = UseQueryResult<Array<DeviceMeasurement>, ErrorType<unknown>>;
export type DeviceTelemetryVariantsQueryResult = UseQueryResult<Array<DeviceTelemetryVariant>, ErrorType<unknown>>;

/** `refresh` keeps the list current while it is open; a form that only picks from it doesn't need that. */
export function useDevicesQuery(params?: DevicesListParams, { refresh = false }: { refresh?: boolean } = {}) {
  return useQuery({
    ...deviceRepository.list(params),
    refetchInterval: (query) => refresh && deviceListRefreshMs(query.state.data?.length ?? 0),
  });
}

export function useDeviceQuery(deviceUuid: string) {
  return useQuery({ ...deviceRepository.retrieve(deviceUuid), refetchInterval: REFRESH_MS });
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
