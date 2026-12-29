import { isActive } from "@mtt/domain/export/Export";
import { ExportStatus } from "@mtt/domain/export/status";
import { playSound } from "@mtt/ui/sound";
import { useLocation } from "@tanstack/react-router";
import { useEffect } from "react";
import type { Dispatch, SetStateAction } from "react";
import { useNewAlarmsQueries } from "@/features/alarm/queries";
import { useMe } from "@/features/auth/use-me";
import { EXPORT_PAGE } from "@/features/export/model";
import { useExportsQuery } from "@/features/export/queries";
import { useMeshesQuery } from "@/features/mesh/queries";
import { useArrivals } from "@/hooks/use-arrivals";
import type { News } from "../news";
import { CONSOLE_PAGES } from "../pages";
import { isOnPage } from "../use-console-nav";

const NEWS_PAGES = ["alarms", "csvDownloads", "archive"] as const satisfies ReadonlyArray<keyof News>;

/**
 * Watches the caller's meshes and exports from any page, and rings when an alarm is raised or an
 * export ends. The rail counts the same things, for who doesn't hear it. Mounted only while sound is on.
 */
export function ConsoleAlerts({ setNews }: { setNews: Dispatch<SetStateAction<News>> }): null {
  const { me } = useMe();
  const meshes = useMeshesQuery();
  // A public mesh someone else owns is theirs to watch.
  const own = me ? (meshes.data ?? []).filter((mesh) => mesh.owner_id === me.id).map((mesh) => mesh.id) : [];
  const alarms = useNewAlarmsQueries(own);
  const exports = useExportsQuery({ inBackground: true });
  const add = (page: keyof News, count: number) => setNews((news) => ({ ...news, [page]: (news[page] ?? 0) + count }));

  // By row and not by the latest time: an alarm raised late carries the time its condition started.
  useArrivals(
    Object.fromEntries(own.map((meshId, index) => [meshId, alarms[index]?.data?.alarms])),
    (alarm) => [alarm.time, alarm.node_id, alarm.channel, alarm.detector, alarm.source, alarm.rule_id].join("|"),
    (arrived) => {
      playSound(arrived.every((alarm) => alarm.detector === "absence") ? "warning" : "bell");
      add("alarms", arrived.length);
    },
  );
  useArrivals(
    { exports: exports.data?.filter((row) => !isActive(row.status)) },
    (row) => row.id,
    (ended) => {
      playSound(ended.some((row) => row.status === ExportStatus.Failed) ? "error" : "success");
      for (const row of ended) {
        add(EXPORT_PAGE[row.format], 1);
      }
    },
  );

  // Opening a page reads its news, and so does leaving it: what came meanwhile was on screen.
  const page = useLocation({
    select: ({ pathname }) => NEWS_PAGES.find((key) => isOnPage(CONSOLE_PAGES[key].to, pathname)),
  });
  useEffect(() => {
    if (!page) {
      return;
    }
    const clear = () => setNews((news) => ({ ...news, [page]: 0 }));
    clear();
    return clear;
  }, [page, setNews]);
  useEffect(() => () => setNews({}), [setNews]);

  return null;
}
