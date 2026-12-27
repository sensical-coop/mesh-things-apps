import {
  getOwnersMeApiKeysCreateMutationOptions,
  getOwnersMeApiKeysDestroyMutationOptions,
  getOwnersMeApiKeysListQueryOptions,
} from "@mtt/contracts/api";

export const apiKeyRepository = {
  list: getOwnersMeApiKeysListQueryOptions,
  create: getOwnersMeApiKeysCreateMutationOptions,
  destroy: getOwnersMeApiKeysDestroyMutationOptions,
};
