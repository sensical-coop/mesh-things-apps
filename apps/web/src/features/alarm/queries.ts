import { useInfiniteQuery, useQueries, useQuery } from "@tanstack/react-query";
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

/** The alarms of the last day on each mesh, in the order given, read again also while the tab is hidden. */
export function useNewAlarmsQueries(meshIds: ReadonlyArray<string>) {
  // shortcut: one request a minute per mesh, move to a cross-mesh route when the API has one or an owner nears 100 meshes.
  return useQueries({
    queries: meshIds.map((meshId) => ({
      ...alarmRepository.recent(meshId, { repeats: "false" }),
      refetchInterval: REFRESH_MS,
      refetchIntervalInBackground: true,
    })),
  });
}

/** The alarms set on the devices of a mesh, paused ones included. */
export function useMeshAlarmRulesQuery(meshId: string | undefined) {
  return useQuery({ ...alarmRepository.onMesh(meshId ?? ""), enabled: Boolean(meshId) });
}

/** The alarms set on a device and its channels, paused ones included. */
export function useDeviceAlarmRulesQuery(deviceUuid: string, enabled = true) {
  return useQuery({ ...alarmRepository.onDevice(deviceUuid), enabled });
}
