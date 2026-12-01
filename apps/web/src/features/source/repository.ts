import {
  getSourcesCreateMutationOptions,
  getSourcesDestroyMutationOptions,
  getSourcesListQueryOptions,
  getSourcesRestartCreateMutationOptions,
  getSourcesUpdateMutationOptions,
} from "@mtt/contracts/api";

export const sourceRepository = {
  list: getSourcesListQueryOptions,
  create: getSourcesCreateMutationOptions,
  update: getSourcesUpdateMutationOptions,
  destroy: getSourcesDestroyMutationOptions,
  restart: getSourcesRestartCreateMutationOptions,
};
