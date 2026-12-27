import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { REFRESH_MS } from "@/lib/refresh";
import { alarmRepository } from "./repository";

/** The most the API lists at once. */
const EVENTS_PAGE = 500;

/** How many alarms a mesh raised on each of its last 371 UTC days. */
export function useAlarmDaysQuery(meshId: string) {
  return useQuery({ ...alarmRepository.days(meshId), refetchInterval: REFRESH_MS });
}

/** A mesh's alarms in `range`, newest first. `newOnly` leaves out those raised again while they held. */
export function useAlarmEventsQuery(
  meshId: string,
  range: { start: string; stop?: string } | null,
  { newOnly }: { newOnly: boolean },
) {
  return useInfiniteQuery({
    ...alarmRepository.events(meshId, { ...range, limit: EVENTS_PAGE, ...(newOnly ? { repeats: "false" } : {}) }),
    enabled: range !== null,
    refetchInterval: REFRESH_MS,
  });
}

/** The channels of a mesh with a detector on. */
export function useMeshDetectorsQuery(meshId: string | undefined) {
  return useQuery({ ...alarmRepository.onMesh(meshId ?? ""), enabled: Boolean(meshId) });
}
