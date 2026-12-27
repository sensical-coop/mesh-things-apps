import {
  getMeshesCreateMutationOptions,
  getMeshesDestroyMutationOptions,
  getMeshesDevicesListQueryOptions,
  getMeshesListQueryOptions,
  getMeshesRetrieveQueryOptions,
  getMeshesUpdateMutationOptions,
  getOwnersMeDevicesRetrieveQueryOptions,
  getProtocolsListQueryOptions,
} from "@mtt/contracts/api";

export const meshRepository = {
  list: getMeshesListQueryOptions,
  retrieve: getMeshesRetrieveQueryOptions,
  create: getMeshesCreateMutationOptions,
  update: getMeshesUpdateMutationOptions,
  destroy: getMeshesDestroyMutationOptions,
  devices: getMeshesDevicesListQueryOptions,
  /** The devices of every mesh the caller owns. */
  ownDevices: () => getOwnersMeDevicesRetrieveQueryOptions({ owned: true }),
  protocols: getProtocolsListQueryOptions,
};
