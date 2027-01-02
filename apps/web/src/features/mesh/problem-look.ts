import {
  RiBaseStationLine,
  RiForbidLine,
  RiGitBranchLine,
  RiSoundModuleLine,
  RiTimeLine,
  RiVolumeMuteLine,
} from "@remixicon/react";
import type { RemixiconComponentType } from "@remixicon/react";
import { useMemo } from "react";
import { defineMessage, useIntl } from "react-intl";
import type { MessageDescriptor } from "react-intl";
import { MESH_PROBLEMS } from "./model";
import type { MeshProblem } from "./model";

/** How each problem looks and reads, wherever it is listed or filtered by. `hint` may use `{preset}`. */
export const MESH_PROBLEM_LOOK: Record<
  MeshProblem,
  {
    icon: RemixiconComponentType;
    variant: "destructive" | "warning" | undefined;
    label: MessageDescriptor;
    hint: MessageDescriptor;
  }
> = {
  gatewaysDown: {
    icon: RiBaseStationLine,
    variant: "destructive",
    label: defineMessage({ id: "page.meshes.detail.attention.gatewaysDown", defaultMessage: "Gateways down" }),
    hint: defineMessage({
      id: "page.meshes.detail.attention.gatewaysDownHint",
      defaultMessage: "Packets that are only received by these gateways don't appear here.",
    }),
  },
  wentQuiet: {
    icon: RiVolumeMuteLine,
    variant: "warning",
    label: defineMessage({ id: "page.meshes.detail.attention.wentQuiet", defaultMessage: "Recently offline" }),
    hint: defineMessage({
      id: "page.meshes.detail.attention.wentQuietHint",
      defaultMessage: "The devices may be out of battery, out of range or switched off.",
    }),
  },
  mismatched: {
    icon: RiGitBranchLine,
    variant: "warning",
    label: defineMessage({ id: "page.meshes.detail.attention.mismatched", defaultMessage: "Different protocol" }),
    hint: defineMessage({
      id: "page.meshes.detail.attention.mismatchedHint",
      defaultMessage: "Some readings may be lost or misread.",
    }),
  },
  offPreset: {
    icon: RiSoundModuleLine,
    variant: "warning",
    label: defineMessage({ id: "page.meshes.detail.attention.offPreset", defaultMessage: "Different modem preset" }),
    hint: defineMessage({
      id: "page.meshes.detail.attention.offPresetHint",
      defaultMessage: "These devices can't communicate with the rest, which use {preset}.",
    }),
  },
  blocked: {
    icon: RiForbidLine,
    variant: undefined,
    label: defineMessage({ id: "page.meshes.detail.attention.blocked", defaultMessage: "Blocked" }),
    hint: defineMessage({
      id: "page.meshes.detail.attention.blockedHint",
      defaultMessage: "Their packets are not stored.",
    }),
  },
  longSilent: {
    icon: RiTimeLine,
    variant: undefined,
    label: defineMessage({ id: "page.meshes.detail.attention.longSilent", defaultMessage: "Silent for over a day" }),
    hint: defineMessage({
      id: "page.meshes.detail.attention.longSilentHint",
      defaultMessage: "On a public mesh, these are often nodes that are only passing through.",
    }),
  },
};

export function useMeshProblemLabels(): Record<MeshProblem, string> {
  const { formatMessage } = useIntl();
  return useMemo(
    () =>
      Object.fromEntries(
        MESH_PROBLEMS.map((problem) => [problem, formatMessage(MESH_PROBLEM_LOOK[problem].label)]),
      ) as Record<MeshProblem, string>,
    [formatMessage],
  );
}
