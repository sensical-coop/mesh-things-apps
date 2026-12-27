import { ExportFormat } from "@mtt/domain/export/status";
import {
  RiAlertFill,
  RiCheckboxCircleFill,
  RiDeleteBinLine,
  RiDownloadLine,
  RiErrorWarningFill,
  RiPauseCircleLine,
  RiPlugLine,
  RiWifiOffLine,
} from "@remixicon/react";
import type { RemixiconComponentType } from "@remixicon/react";
import type { MessageDescriptor } from "react-intl";
import { meshDevicesSearch, MESH_DEVICES_ANCHOR } from "@/features/mesh/devices-link";
import { MESH_STATUSES } from "@/features/mesh/model";
import { MESH_PROBLEM_LOOK } from "@/features/mesh/problem-look";
import { routes } from "@/router";
import type { Issue, IssueKind, Severity } from "./model";

type KindLook = {
  icon: RemixiconComponentType;
  label: MessageDescriptor;
  /** Says since when even without a date: for silence, no date means never heard. */
  neverHeard?: boolean;
};

export const ISSUE_KINDS: Record<IssueKind, KindLook> = {
  noneLive: {
    icon: RiWifiOffLine,
    label: { id: "page.overview.issue.noneLive", defaultMessage: "No device live" },
    neverHeard: true,
  },
  gatewaysDown: { ...MESH_PROBLEM_LOOK.gatewaysDown, neverHeard: true },
  sourceDisconnected: {
    icon: RiPlugLine,
    label: MESH_STATUSES.sourceDisconnected.label,
  },
  sourcePaused: {
    icon: RiPauseCircleLine,
    label: MESH_STATUSES.sourcePaused.label,
  },
  scheduledForDeletion: {
    icon: RiDeleteBinLine,
    label: MESH_STATUSES.scheduledForDeletion.label,
  },
  deletionOverdue: {
    icon: RiDeleteBinLine,
    label: { id: "page.overview.issue.deletionOverdue", defaultMessage: "Deletion overdue" },
  },
  deletionSoon: {
    icon: RiDeleteBinLine,
    label: { id: "page.overview.issue.deletionSoon", defaultMessage: "Readings deleted soon" },
  },
  wentQuiet: MESH_PROBLEM_LOOK.wentQuiet,
  mismatched: MESH_PROBLEM_LOOK.mismatched,
  offPreset: MESH_PROBLEM_LOOK.offPreset,
  exportFailed: {
    icon: RiDownloadLine,
    label: { id: "page.overview.issue.exportFailed", defaultMessage: "Download failed" },
  },
  blocked: MESH_PROBLEM_LOOK.blocked,
};

type Mark = { icon: RemixiconComponentType; className: string };

/** How a severity reads: the text colour of its notices, and the mark of a mesh whose worst notice it is. */
export const SEVERITY_LOOK: Record<Severity, { text: string; mark: Mark | null }> = {
  0: {
    text: "text-status-rose-text [&>svg]:text-accent-500",
    mark: { icon: RiErrorWarningFill, className: "text-accent-500" },
  },
  1: { text: "text-status-orange-text", mark: { icon: RiAlertFill, className: "text-status-orange-fill" } },
  2: { text: "text-text-secondary", mark: null },
};

export const OK_MARK: Mark = { icon: RiCheckboxCircleFill, className: "text-status-lime-fill" };

export function hasTime({ at, kind }: Issue): boolean {
  return at !== null || ISSUE_KINDS[kind].neverHeard === true;
}

function meshTarget(meshId: string, search: Record<string, string>, hash?: string) {
  return { to: routes.mesh, params: { meshId }, search, hash };
}

/** Where the issue is dealt with; a mesh's opens on its devices, filtered as the URL keys of that tab say. */
export function issueTarget(issue: Issue) {
  switch (issue.kind) {
    case "noneLive":
      return meshTarget(issue.meshId, meshDevicesSearch({ radio: "silent" }), MESH_DEVICES_ANCHOR);
    case "gatewaysDown":
    case "wentQuiet":
    case "mismatched":
    case "offPreset":
    case "blocked":
      return meshTarget(issue.meshId, meshDevicesSearch({ problem: issue.kind }), MESH_DEVICES_ANCHOR);
    case "scheduledForDeletion":
      return meshTarget(issue.meshId, {});
    case "exportFailed":
      return issue.format === ExportFormat.Parquet
        ? { to: routes.archive, search: { mesh: issue.meshId } }
        : { to: routes.csvDownloads };
    case "deletionSoon":
    case "deletionOverdue":
      return { to: routes.dataDeletions };
    case "sourceDisconnected":
    case "sourcePaused":
      return { to: routes.sources };
  }
}
