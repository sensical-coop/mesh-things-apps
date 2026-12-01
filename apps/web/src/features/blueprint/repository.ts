import {
  getAlgorithmsListQueryOptions,
  getPostprocessingBlueprintsCreateMutationOptions,
  getPostprocessingBlueprintsDestroyMutationOptions,
  getPostprocessingBlueprintsListQueryOptions,
  getPostprocessingBlueprintsListQueryKey,
  getPostprocessingBlueprintsRetrieveQueryOptions,
  getPostprocessingBlueprintsRetrieveQueryKey,
  getPostprocessingBlueprintsUpdateMutationOptions,
  getPostprocessingBlueprintsVersionsCreateMutationOptions,
  getPostprocessingBlueprintsVersionsListQueryOptions,
  getPostprocessingBlueprintsVersionsListQueryKey,
  getPostprocessingBlueprintsVersionsRetrieveQueryOptions,
} from "@mtt/contracts/api";

export const blueprintRepository = {
  list: getPostprocessingBlueprintsListQueryOptions,
  listKey: getPostprocessingBlueprintsListQueryKey,
  retrieve: getPostprocessingBlueprintsRetrieveQueryOptions,
  retrieveKey: getPostprocessingBlueprintsRetrieveQueryKey,
  create: getPostprocessingBlueprintsCreateMutationOptions,
  update: getPostprocessingBlueprintsUpdateMutationOptions,
  destroy: getPostprocessingBlueprintsDestroyMutationOptions,
  versions: getPostprocessingBlueprintsVersionsListQueryOptions,
  versionsKey: getPostprocessingBlueprintsVersionsListQueryKey,
  version: getPostprocessingBlueprintsVersionsRetrieveQueryOptions,
  createVersion: getPostprocessingBlueprintsVersionsCreateMutationOptions,
  /** Defined in the API's code: they change only with a deploy, so one read per session. */
  algorithms: () => ({ ...getAlgorithmsListQueryOptions(), staleTime: Infinity }),
};
