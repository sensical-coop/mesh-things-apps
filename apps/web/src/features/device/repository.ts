import {
  devicesUpdate,
  getDevicesCreateMutationOptions,
  getDevicesListQueryOptions,
  getDevicesMeasurementsListQueryOptions,
  getDevicesMeasurementsUpdateMutationOptions,
  getDevicesRetrieveQueryOptions,
  getDevicesTelemetryVariantsListQueryOptions,
  getDevicesUpdateMutationOptions,
  getTelemetryVariantsListQueryOptions,
} from "@mtt/contracts/api";

export const deviceRepository = {
  list: getDevicesListQueryOptions,
  retrieve: getDevicesRetrieveQueryOptions,
  create: getDevicesCreateMutationOptions,
  update: getDevicesUpdateMutationOptions,
  /** One device of a bulk run, outside a mutation of its own. */
  setAllowed: (deviceUuid: string, allowed: boolean) => devicesUpdate(deviceUuid, { is_allowed: allowed }),
  measurements: getDevicesMeasurementsListQueryOptions,
  measurementUpdate: getDevicesMeasurementsUpdateMutationOptions,
  telemetryVariants: getDevicesTelemetryVariantsListQueryOptions,
  /**
   * Every telemetry variant any device has reported. Needs a signed-in, verified owner. Grows only as
   * devices report new variants, so pages share it for a while instead of asking every 30 s.
   */
  variantCatalog: () => ({ ...getTelemetryVariantsListQueryOptions(), staleTime: 5 * 60_000 }),
};
