import {
  getMeshesCreateMutationOptions,
  getMeshesDestroyMutationOptions,
  getMeshesDevicesListQueryOptions,
  getMeshesDevicesListQueryKey,
  getMeshesLinksListQueryOptions,
  getMeshesListQueryOptions,
  getMeshesListQueryKey,
  getMeshesRetrieveQueryOptions,
  getMeshesRetrieveQueryKey,
  getMeshesTraceroutesListQueryOptions,
  getMeshesUpdateMutationOptions,
  getProtocolsListQueryOptions,
} from "@mtt/contracts/api";

export const meshRepository = {
  list: getMeshesListQueryOptions,
  listKey: getMeshesListQueryKey,
  retrieve: getMeshesRetrieveQueryOptions,
  retrieveKey: getMeshesRetrieveQueryKey,
  create: getMeshesCreateMutationOptions,
  update: getMeshesUpdateMutationOptions,
  destroy: getMeshesDestroyMutationOptions,
  devices: getMeshesDevicesListQueryOptions,
  devicesKey: getMeshesDevicesListQueryKey,
  links: getMeshesLinksListQueryOptions,
  traceroutes: getMeshesTraceroutesListQueryOptions,
  protocols: getProtocolsListQueryOptions,
};
