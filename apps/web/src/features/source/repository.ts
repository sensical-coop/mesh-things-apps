import {
  getSourcesCreateMutationOptions,
  getSourcesDestroyMutationOptions,
  getSourcesListQueryOptions,
  getSourcesRestartCreateMutationOptions,
  getSourcesUpdateMutationOptions,
  sourcesRestartCreate,
} from "@mtt/contracts/api";

export const sourceRepository = {
  list: getSourcesListQueryOptions,
  create: getSourcesCreateMutationOptions,
  update: getSourcesUpdateMutationOptions,
  destroy: getSourcesDestroyMutationOptions,
  restart: getSourcesRestartCreateMutationOptions,
  /** One source of a bulk run, outside a mutation of its own. */
  restartOne: (sourceId: string) => sourcesRestartCreate(sourceId),
};
