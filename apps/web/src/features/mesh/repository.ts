import {
  getMeshesCreateMutationOptions,
  getMeshesDestroyMutationOptions,
  getMeshesDevicesListQueryOptions,
  getMeshesLinksListQueryOptions,
  getMeshesListQueryOptions,
  getMeshesRetrieveQueryOptions,
  getMeshesTraceroutesListQueryOptions,
  getMeshesUpdateMutationOptions,
  getProtocolsListQueryOptions,
} from "@mtt/contracts/api";

export const meshRepository = {
  list: getMeshesListQueryOptions,
  retrieve: getMeshesRetrieveQueryOptions,
  create: getMeshesCreateMutationOptions,
  update: getMeshesUpdateMutationOptions,
  destroy: getMeshesDestroyMutationOptions,
  devices: getMeshesDevicesListQueryOptions,
  links: getMeshesLinksListQueryOptions,
  traceroutes: getMeshesTraceroutesListQueryOptions,
  protocols: getProtocolsListQueryOptions,
};
