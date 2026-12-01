import {
  getAlgorithmsListQueryOptions,
  getPostprocessingBlueprintsCreateMutationOptions,
  getPostprocessingBlueprintsDestroyMutationOptions,
  getPostprocessingBlueprintsListQueryOptions,
  getPostprocessingBlueprintsRetrieveQueryOptions,
  getPostprocessingBlueprintsUpdateMutationOptions,
  getPostprocessingBlueprintsVersionsCreateMutationOptions,
  getPostprocessingBlueprintsVersionsListQueryOptions,
  getPostprocessingBlueprintsVersionsRetrieveQueryOptions,
} from "@mtt/contracts/api";

export const blueprintRepository = {
  list: getPostprocessingBlueprintsListQueryOptions,
  retrieve: getPostprocessingBlueprintsRetrieveQueryOptions,
  create: getPostprocessingBlueprintsCreateMutationOptions,
  update: getPostprocessingBlueprintsUpdateMutationOptions,
  destroy: getPostprocessingBlueprintsDestroyMutationOptions,
  versions: getPostprocessingBlueprintsVersionsListQueryOptions,
  version: getPostprocessingBlueprintsVersionsRetrieveQueryOptions,
  createVersion: getPostprocessingBlueprintsVersionsCreateMutationOptions,
  /** Defined in the API's code: they change only with a deploy, so one read per session. */
  algorithms: () => ({ ...getAlgorithmsListQueryOptions(), staleTime: Infinity }),
};
