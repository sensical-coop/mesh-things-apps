import {
  getDevicesPostprocessingsBackfillsCreateMutationOptions,
  getDevicesPostprocessingsBackfillsListQueryOptions,
  getDevicesPostprocessingsCalibrationsCreateMutationOptions,
  getDevicesPostprocessingsCalibrationsDestroyMutationOptions,
  getDevicesPostprocessingsCalibrationsListQueryOptions,
  getDevicesPostprocessingsCreateMutationOptions,
  getDevicesPostprocessingsDestroyMutationOptions,
  getDevicesPostprocessingsListQueryOptions,
  getDevicesPostprocessingsUpdateMutationOptions,
} from "@mtt/contracts/api";

/** Blueprints attached to one device: wiring, calibration history and backfills. */
export const postprocessingRepository = {
  list: getDevicesPostprocessingsListQueryOptions,
  attach: getDevicesPostprocessingsCreateMutationOptions,
  update: getDevicesPostprocessingsUpdateMutationOptions,
  detach: getDevicesPostprocessingsDestroyMutationOptions,
  calibrations: getDevicesPostprocessingsCalibrationsListQueryOptions,
  calibrate: getDevicesPostprocessingsCalibrationsCreateMutationOptions,
  removeCalibration: getDevicesPostprocessingsCalibrationsDestroyMutationOptions,
  backfills: getDevicesPostprocessingsBackfillsListQueryOptions,
  backfill: getDevicesPostprocessingsBackfillsCreateMutationOptions,
};
