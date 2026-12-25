import {
  RiDeleteBinLine,
  RiDownloadLine,
  RiErrorWarningLine,
  RiPauseCircleLine,
  RiPlugLine,
  RiWifiOffLine,
} from "@remixicon/react";
import type { RemixiconComponentType } from "@remixicon/react";
import { useMemo } from "react";
import { useIntl } from "react-intl";
import { MESH_PROBLEM_ICONS } from "@/features/mesh/problem-look";
import { useMeshProblemLabels } from "@/features/mesh/use-mesh-problem-labels";
import type { HomeIssue, HomeIssueKind } from "./issues";

export const ISSUE_ICONS: Record<HomeIssueKind, RemixiconComponentType> = {
  ...MESH_PROBLEM_ICONS,
  noneLive: RiWifiOffLine,
  devicesFailed: RiErrorWarningLine,
  scheduledForDeletion: RiDeleteBinLine,
  sourceDisconnected: RiPlugLine,
  sourcePaused: RiPauseCircleLine,
  deletionSoon: RiDeleteBinLine,
  deletionOverdue: RiDeleteBinLine,
  exportFailed: RiDownloadLine,
};

/** By severity. */
export const ISSUE_TEXT = [
  "text-status-rose-text [&>svg]:text-accent-500",
  "text-status-orange-text",
  "text-text-secondary",
] as const;

/** Whether to say since when: always for silence, where no date means never heard. */
export function hasTime({ at, kind }: HomeIssue): boolean {
  return at !== null || kind === "noneLive" || kind === "gatewaysDown";
}

export function useIssueLabels(): Record<HomeIssueKind, string> {
  const { formatMessage } = useIntl();
  const problemLabels = useMeshProblemLabels();
  return useMemo(
    () => ({
      ...problemLabels,
      noneLive: formatMessage({ id: "page.overview.issue.noneLive", defaultMessage: "No device live" }),
      devicesFailed: formatMessage({
        id: "page.overview.issue.devicesFailed",
        defaultMessage: "Its devices didn't load",
      }),
      sourceDisconnected: formatMessage({
        id: "feature.mesh.status.sourceDisconnected",
        defaultMessage: "Source disconnected",
      }),
      sourcePaused: formatMessage({ id: "feature.mesh.status.sourcePaused", defaultMessage: "Source paused" }),
      scheduledForDeletion: formatMessage({
        id: "feature.mesh.status.scheduledForDeletion",
        defaultMessage: "Scheduled for deletion",
      }),
      deletionSoon: formatMessage({
        id: "page.overview.issue.deletionSoon",
        defaultMessage: "Readings deleted soon",
      }),
      deletionOverdue: formatMessage({
        id: "page.overview.issue.deletionOverdue",
        defaultMessage: "Deletion overdue",
      }),
      exportFailed: formatMessage({ id: "page.overview.issue.exportFailed", defaultMessage: "Download failed" }),
    }),
    [formatMessage, problemLabels],
  );
}
