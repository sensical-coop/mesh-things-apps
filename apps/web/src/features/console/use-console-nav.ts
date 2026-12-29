import {
  RiAlarmWarningLine,
  RiArchive2Line,
  RiDeleteBin6Line,
  RiDownload2Line,
  RiFlowChart,
  RiHome5Line,
  RiLoginBoxLine,
  RiLogoutBoxRLine,
  RiNodeTree,
  RiPriceTag3Line,
  RiRouterLine,
  RiUserStarLine,
} from "@remixicon/react";
import type { RemixiconComponentType } from "@remixicon/react";
import { useContext } from "react";
import { useIntl } from "react-intl";
import { useSuperuserCounts } from "@/features/attention/use-superuser-counts";
import { useMe } from "@/features/auth/use-me";
import { routes } from "@/router";
import { NewsContext } from "./news";
import { CONSOLE_PAGES } from "./pages";
import type { ConsolePage, ConsolePageKey } from "./pages";

type ConsoleNavItem = {
  to: string;
  title: string;
  icon: RemixiconComponentType;
  /** Something waiting on this page; shown as a badge, read as `countLabel`. */
  count?: number;
  countLabel?: string;
};

export type ConsoleNavSection = {
  /** No label for the first section, as in a mail app's inbox. */
  label?: string;
  items: Array<ConsoleNavItem>;
};

// Profile has no link in the rail (the account menu opens it), so it has no icon either.
const ICONS: Record<Exclude<ConsolePageKey, "profile">, RemixiconComponentType> = {
  home: RiHome5Line,
  meshes: RiNodeTree,
  devices: RiRouterLine,
  alarms: RiAlarmWarningLine,
  blueprints: RiFlowChart,
  csvDownloads: RiDownload2Line,
  archive: RiArchive2Line,
  sources: RiLoginBoxLine,
  sinks: RiLogoutBoxRLine,
  operatorRequests: RiUserStarLine,
  planRequests: RiPriceTag3Line,
  dataDeletions: RiDeleteBin6Line,
};

/** Whether `pathname` is a nav page or a record under it. Every page is under the home, so that one only matches itself. */
export function isOnPage(to: string, pathname: string): boolean {
  return pathname === to || (to !== routes.console && pathname.startsWith(`${to}/`));
}

/** The console's pages, grouped as the rail shows them; what a role can't open is left out. */
export function useConsoleNav(): Array<ConsoleNavSection> {
  const { formatMessage } = useIntl();
  const { me } = useMe();
  const { pendingRequests, pendingPlanRequests, overdueDeletions } = useSuperuserCounts();
  const news = useContext(NewsContext);
  const newCount = (count = 0) => ({
    count,
    countLabel: formatMessage({ id: "console.header.newCount", defaultMessage: "{count} new" }, { count }),
  });

  const counts: Partial<Record<ConsolePageKey, Pick<ConsoleNavItem, "count" | "countLabel">>> = {
    alarms: newCount(news.alarms),
    csvDownloads: newCount(news.csvDownloads),
    archive: newCount(news.archive),
    operatorRequests: {
      count: pendingRequests,
      countLabel: formatMessage(
        { id: "console.header.operatorRequestsCount", defaultMessage: "{count} waiting" },
        { count: pendingRequests },
      ),
    },
    planRequests: {
      count: pendingPlanRequests,
      countLabel: formatMessage(
        { id: "console.header.planRequestsCount", defaultMessage: "{count} waiting" },
        { count: pendingPlanRequests },
      ),
    },
    dataDeletions: {
      count: overdueDeletions,
      countLabel: formatMessage(
        { id: "console.header.dataDeletionsCount", defaultMessage: "{count} overdue" },
        { count: overdueDeletions },
      ),
    },
  };
  const items = (keys: Array<keyof typeof ICONS>): Array<ConsoleNavItem> =>
    keys
      .filter((key) => (CONSOLE_PAGES[key] as ConsolePage).allow?.(me) ?? true)
      .map((key) => ({
        to: CONSOLE_PAGES[key].to,
        title: formatMessage(CONSOLE_PAGES[key].title),
        icon: ICONS[key],
        ...counts[key],
      }));

  return [
    { items: items(["home", "meshes", "devices"]) },
    {
      label: formatMessage({ id: "console.header.automation", defaultMessage: "Automation" }),
      items: items(["alarms", "blueprints"]),
    },
    {
      label: formatMessage({ id: "console.header.data", defaultMessage: "Data" }),
      items: items(["csvDownloads", "archive", "sources", "sinks"]),
    },
    {
      label: formatMessage({ id: "console.header.management", defaultMessage: "Management" }),
      items: items(["operatorRequests", "planRequests", "dataDeletions"]),
    },
  ].filter((section) => section.items.length > 0);
}
