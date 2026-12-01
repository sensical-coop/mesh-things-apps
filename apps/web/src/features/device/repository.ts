import {
  getDevicesCreateMutationOptions,
  getDevicesListQueryOptions,
  getDevicesListQueryKey,
  getDevicesMeasurementsListQueryOptions,
  getDevicesMeasurementsListQueryKey,
  getDevicesMeasurementsRetrieveQueryOptions,
  getDevicesMeasurementsRetrieveQueryKey,
  getDevicesMeasurementsUpdateMutationOptions,
  getDevicesRetrieveQueryOptions,
  getDevicesRetrieveQueryKey,
  getDevicesTelemetryVariantsListQueryOptions,
  getDevicesUpdateMutationOptions,
  getTelemetryVariantsListQueryOptions,
} from "@mtt/contracts/api";

export const deviceRepository = {
  list: getDevicesListQueryOptions,
  listKey: getDevicesListQueryKey,
  retrieve: getDevicesRetrieveQueryOptions,
  retrieveKey: getDevicesRetrieveQueryKey,
  create: getDevicesCreateMutationOptions,
  update: getDevicesUpdateMutationOptions,
  measurements: getDevicesMeasurementsListQueryOptions,
  measurementsKey: getDevicesMeasurementsListQueryKey,
  measurement: getDevicesMeasurementsRetrieveQueryOptions,
  measurementKey: getDevicesMeasurementsRetrieveQueryKey,
  measurementUpdate: getDevicesMeasurementsUpdateMutationOptions,
  telemetryVariants: getDevicesTelemetryVariantsListQueryOptions,
  /**
   * Every telemetry variant any device has reported. Needs a signed-in, verified owner. Grows only as
   * devices report new variants, so pages share it for a while instead of asking every 30 s.
   */
  variantCatalog: () => ({ ...getTelemetryVariantsListQueryOptions(), staleTime: 5 * 60_000 }),
};
