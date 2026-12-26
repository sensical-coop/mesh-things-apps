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
  RiRouterLine,
  RiPriceTag3Line,
  RiUserStarLine,
} from "@remixicon/react";
import type { RemixiconComponentType } from "@remixicon/react";
import { useIntl } from "react-intl";
import { useMe } from "@/features/auth/use-me";
import { useSuperuserCounts } from "@/features/operator-request/use-superuser-counts";
import { routes } from "@/router";

export type ConsoleNavItem = {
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

/** Whether `pathname` is a nav page or a record under it. Every page is under the home, so that one only matches itself. */
export function isOnPage(to: string, pathname: string): boolean {
  return pathname === to || (to !== routes.console && pathname.startsWith(`${to}/`));
}

/** The console's pages, grouped as the rail shows them; what a role can't open is left out. */
export function useConsoleNav(): Array<ConsoleNavSection> {
  const { formatMessage } = useIntl();
  const { isOperator, isSuperuser } = useMe();
  const { pendingRequests, pendingPlanRequests, overdueDeletions } = useSuperuserCounts();

  const sections: Array<ConsoleNavSection> = [
    {
      items: [
        {
          to: routes.console,
          title: formatMessage({ id: "console.nav.home", defaultMessage: "Home" }),
          icon: RiHome5Line,
        },
        {
          to: routes.meshes,
          title: formatMessage({ id: "console.footer.meshes", defaultMessage: "Meshes" }),
          icon: RiNodeTree,
        },
        {
          to: routes.devices,
          title: formatMessage({ id: "console.footer.devices", defaultMessage: "Devices" }),
          icon: RiRouterLine,
        },
      ],
    },
    {
      label: formatMessage({ id: "console.header.automation", defaultMessage: "Automation" }),
      items: [
        {
          to: routes.alarms,
          title: formatMessage({ id: "console.footer.alarms", defaultMessage: "Alarms" }),
          icon: RiAlarmWarningLine,
        },
        {
          to: routes.blueprints,
          title: formatMessage({ id: "console.footer.blueprints", defaultMessage: "Blueprints" }),
          icon: RiFlowChart,
        },
      ],
    },
    {
      label: formatMessage({ id: "console.header.data", defaultMessage: "Data" }),
      items: [
        {
          to: routes.csvDownloads,
          title: formatMessage({ id: "console.header.data.csvDownloads", defaultMessage: "CSV downloads" }),
          icon: RiDownload2Line,
        },
        // Sources, sinks and the archive are for operators.
        ...(isOperator
          ? [
              {
                to: routes.archive,
                title: formatMessage({ id: "console.header.data.archive", defaultMessage: "Archive" }),
                icon: RiArchive2Line,
              },
              {
                to: routes.sources,
                title: formatMessage({ id: "console.footer.sources", defaultMessage: "Sources" }),
                icon: RiLoginBoxLine,
              },
              {
                to: routes.sinks,
                title: formatMessage({ id: "console.header.data.sinks", defaultMessage: "Sinks" }),
                icon: RiLogoutBoxRLine,
              },
            ]
          : []),
      ],
    },
  ];

  if (isSuperuser) {
    sections.push({
      label: formatMessage({ id: "console.header.management", defaultMessage: "Management" }),
      items: [
        {
          to: routes.operatorRequests,
          title: formatMessage({
            id: "console.header.management.operatorRequests",
            defaultMessage: "Operator requests",
          }),
          icon: RiUserStarLine,
          count: pendingRequests,
          countLabel: formatMessage(
            { id: "console.header.operatorRequestsCount", defaultMessage: "{count} waiting" },
            { count: pendingRequests },
          ),
        },
        {
          to: routes.planRequests,
          title: formatMessage({ id: "console.header.management.planRequests", defaultMessage: "Plan requests" }),
          icon: RiPriceTag3Line,
          count: pendingPlanRequests,
          countLabel: formatMessage(
            { id: "console.header.planRequestsCount", defaultMessage: "{count} waiting" },
            { count: pendingPlanRequests },
          ),
        },
        {
          to: routes.dataDeletions,
          title: formatMessage({
            id: "console.header.management.dataDeletions",
            defaultMessage: "Scheduled deletions",
          }),
          icon: RiDeleteBin6Line,
          count: overdueDeletions,
          countLabel: formatMessage(
            { id: "console.header.dataDeletionsCount", defaultMessage: "{count} overdue" },
            { count: overdueDeletions },
          ),
        },
      ],
    });
  }
  return sections;
}
