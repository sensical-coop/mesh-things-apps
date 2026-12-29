import { defineMessage } from "react-intl";
import {
  canDecideOperatorRequests,
  canDecidePlanRequests,
  canSeeDataDeletions,
  isOperator,
} from "@/features/auth/principal";
import type { Caller } from "@/features/auth/principal";
import { routes } from "@/router";

export type ConsolePage = {
  to: string;
  title: ReturnType<typeof defineMessage>;
  /** Who opens it; everyone when absent. Routes guard with it, the nav hides by it, and what it shows is fetched by it. */
  allow?: (me: Caller | undefined) => boolean;
};

/** The console's pages, once: where they live, what they're called and who sees them. Routes import it, so no icons. */
export const CONSOLE_PAGES = {
  home: { to: routes.console, title: defineMessage({ id: "console.nav.home", defaultMessage: "Home" }) },
  meshes: { to: routes.meshes, title: defineMessage({ id: "page.meshes.list.title", defaultMessage: "Meshes" }) },
  devices: { to: routes.devices, title: defineMessage({ id: "page.devices.list.title", defaultMessage: "Devices" }) },
  alarms: { to: routes.alarms, title: defineMessage({ id: "page.alarms.list.title", defaultMessage: "Alarms" }) },
  blueprints: {
    to: routes.blueprints,
    title: defineMessage({ id: "page.blueprints.list.title", defaultMessage: "Blueprints" }),
  },
  csvDownloads: {
    to: routes.csvDownloads,
    title: defineMessage({ id: "page.csvDownloads.title", defaultMessage: "CSV downloads" }),
  },
  archive: {
    to: routes.archive,
    title: defineMessage({ id: "page.archive.title", defaultMessage: "Archive" }),
    allow: isOperator,
  },
  sources: {
    to: routes.sources,
    title: defineMessage({ id: "page.sources.list.title", defaultMessage: "Sources" }),
    allow: isOperator,
  },
  sinks: {
    to: routes.sinks,
    title: defineMessage({ id: "page.sinks.list.title", defaultMessage: "Sinks" }),
    allow: isOperator,
  },
  operatorRequests: {
    to: routes.operatorRequests,
    title: defineMessage({ id: "page.operatorRequests.title", defaultMessage: "Operator requests" }),
    allow: canDecideOperatorRequests,
  },
  planRequests: {
    to: routes.planRequests,
    title: defineMessage({ id: "page.planRequests.title", defaultMessage: "Plan requests" }),
    allow: canDecidePlanRequests,
  },
  dataDeletions: {
    to: routes.dataDeletions,
    title: defineMessage({ id: "page.dataDeletions.title", defaultMessage: "Scheduled deletions" }),
    allow: canSeeDataDeletions,
  },
  profile: { to: routes.profile, title: defineMessage({ id: "page.profile.title", defaultMessage: "Profile" }) },
} as const satisfies Record<string, ConsolePage>;

export type ConsolePageKey = keyof typeof CONSOLE_PAGES;
