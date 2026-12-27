import type { ReadingsMeshesAlarmsRetrieveParams } from "@mtt/contracts";
import {
  getDetectorsListQueryOptions,
  getMeshesDetectorsListQueryOptions,
  getReadingsMeshesAlarmsDailyRetrieveQueryOptions,
  getReadingsMeshesAlarmsRetrieveQueryKey,
  getReadingsMeshesAlarmsRetrieveQueryOptions,
  readingsMeshesAlarmsRetrieve,
} from "@mtt/contracts/api";
import { infiniteQueryOptions } from "@tanstack/react-query";

export const alarmRepository = {
  detectors: getDetectorsListQueryOptions,
  onMesh: getMeshesDetectorsListQueryOptions,
  days: getReadingsMeshesAlarmsDailyRetrieveQueryOptions,
  recent: getReadingsMeshesAlarmsRetrieveQueryOptions,
  /** Newest first, a page at a time. The generated options know no cursor. */
  events: (meshId: string, params: ReadingsMeshesAlarmsRetrieveParams) =>
    infiniteQueryOptions({
      queryKey: [...getReadingsMeshesAlarmsRetrieveQueryKey(meshId, params), "pages"],
      queryFn: ({ pageParam, signal }) =>
        readingsMeshesAlarmsRetrieve(meshId, pageParam ? { ...params, before: pageParam } : params, { signal }),
      initialPageParam: "",
      getNextPageParam: (page) => page.next_before,
    }),
};
