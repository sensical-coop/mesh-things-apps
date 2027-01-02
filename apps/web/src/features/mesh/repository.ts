import {
  getMeshesCreateMutationOptions,
  getMeshesDestroyMutationOptions,
  getMeshesDevicesListQueryOptions,
  getMeshesGatewayBrokerCreateMutationOptions,
  getMeshesGatewayBrokerRetrieveQueryKey,
  getMeshesGatewayBrokerRetrieveQueryOptions,
  getMeshesListQueryOptions,
  getMeshesRetrieveQueryOptions,
  getMeshesUpdateMutationOptions,
  getOwnersMeDevicesRetrieveQueryOptions,
  getOwnersMeGatewayBrokerRetrieveQueryOptions,
  getProtocolsListQueryOptions,
} from "@mtt/contracts/api";

export const meshRepository = {
  list: getMeshesListQueryOptions,
  retrieve: getMeshesRetrieveQueryOptions,
  create: getMeshesCreateMutationOptions,
  update: getMeshesUpdateMutationOptions,
  destroy: getMeshesDestroyMutationOptions,
  devices: getMeshesDevicesListQueryOptions,
  ownDevices: () => getOwnersMeDevicesRetrieveQueryOptions({ owned: true }),
  protocols: getProtocolsListQueryOptions,
  gatewayBroker: getMeshesGatewayBrokerRetrieveQueryOptions,
  gatewayBrokerKey: getMeshesGatewayBrokerRetrieveQueryKey,
  createGatewayBroker: getMeshesGatewayBrokerCreateMutationOptions,
  sharedGatewayBroker: getOwnersMeGatewayBrokerRetrieveQueryOptions,
};
