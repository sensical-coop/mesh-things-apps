import type { DeviceMeasurement, DeviceRead, DeviceTelemetryVariant, DevicesListParams } from "@mtt/contracts";
import type { ErrorType } from "@mtt/contracts/runtime";
import { useQuery } from "@tanstack/react-query";
import type { UseQueryResult } from "@tanstack/react-query";
import { deviceRepository } from "./repository";

export type DeviceQueryResult = UseQueryResult<DeviceRead, ErrorType<unknown>>;
export type DeviceMeasurementsQueryResult = UseQueryResult<Array<DeviceMeasurement>, ErrorType<unknown>>;
export type DeviceTelemetryVariantsQueryResult = UseQueryResult<Array<DeviceTelemetryVariant>, ErrorType<unknown>>;

export function useDevicesQuery(params?: DevicesListParams) {
  return useQuery(deviceRepository.list(params));
}

export function useDeviceQuery(deviceUuid: string) {
  return useQuery(deviceRepository.retrieve(deviceUuid));
}

export function useDeviceMeasurementsQuery(deviceUuid: string, enabled = true) {
  return useQuery({ ...deviceRepository.measurements(deviceUuid), enabled });
}

export function useDeviceTelemetryVariantsQuery(deviceUuid: string) {
  return useQuery(deviceRepository.telemetryVariants(deviceUuid));
}

/** Every telemetry variant any device has reported. One request names them all, where per-device lists would cost one each. */
export function useVariantCatalogQuery(enabled: boolean) {
  return useQuery({ ...deviceRepository.variantCatalog(), enabled, retry: false });
}
