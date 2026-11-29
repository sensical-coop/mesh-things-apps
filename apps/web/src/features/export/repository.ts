import {
  getReadingsExportsListQueryOptions,
  getReadingsExportsListQueryKey,
  getReadingsMeshesExportsCreateMutationOptions,
  getReadingsMeshesExportsListQueryOptions,
  getReadingsMeshesExportsListQueryKey,
  getReadingsMeshesExportsRetrieveQueryOptions,
} from "@mtt/contracts/api";

export const exportRepository = {
  list: getReadingsExportsListQueryOptions,
  listKey: getReadingsExportsListQueryKey,
  meshList: getReadingsMeshesExportsListQueryOptions,
  meshListKey: getReadingsMeshesExportsListQueryKey,
  retrieve: getReadingsMeshesExportsRetrieveQueryOptions,
  create: getReadingsMeshesExportsCreateMutationOptions,
};
