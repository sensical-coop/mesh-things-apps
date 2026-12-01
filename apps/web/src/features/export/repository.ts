import {
  getReadingsExportsListQueryOptions,
  getReadingsMeshesExportsCreateMutationOptions,
  getReadingsMeshesExportsListQueryOptions,
} from "@mtt/contracts/api";

export const exportRepository = {
  list: getReadingsExportsListQueryOptions,
  meshList: getReadingsMeshesExportsListQueryOptions,
  create: getReadingsMeshesExportsCreateMutationOptions,
};
