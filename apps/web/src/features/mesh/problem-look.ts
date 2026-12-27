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
      defaultMessage: "What only they hear doesn't reach the mesh.",
    }),
  },
  wentQuiet: {
    icon: RiVolumeMuteLine,
    variant: "warning",
    label: defineMessage({ id: "page.meshes.detail.attention.wentQuiet", defaultMessage: "Went quiet today" }),
    hint: defineMessage({
      id: "page.meshes.detail.attention.wentQuietHint",
      defaultMessage: "Battery, range or switched off.",
    }),
  },
  mismatched: {
    icon: RiGitBranchLine,
    variant: "warning",
    label: defineMessage({ id: "page.meshes.detail.attention.mismatched", defaultMessage: "Other protocol" }),
    hint: defineMessage({
      id: "page.meshes.detail.attention.mismatchedHint",
      defaultMessage: "Some of their readings are lost or misread.",
    }),
  },
  offPreset: {
    icon: RiSoundModuleLine,
    variant: "warning",
    label: defineMessage({ id: "page.meshes.detail.attention.offPreset", defaultMessage: "Other modem preset" }),
    hint: defineMessage({
      id: "page.meshes.detail.attention.offPresetHint",
      defaultMessage: "The rest, on {preset}, can't hear them.",
    }),
  },
  blocked: {
    icon: RiForbidLine,
    variant: undefined,
    label: defineMessage({ id: "page.meshes.detail.attention.blocked", defaultMessage: "Blocked" }),
    hint: defineMessage({
      id: "page.meshes.detail.attention.blockedHint",
      defaultMessage: "Their packets are dropped.",
    }),
  },
  longSilent: {
    icon: RiTimeLine,
    variant: undefined,
    label: defineMessage({ id: "page.meshes.detail.attention.longSilent", defaultMessage: "Silent for over a day" }),
    hint: defineMessage({
      id: "page.meshes.detail.attention.longSilentHint",
      defaultMessage: "On a public mesh, mostly nodes passing through.",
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
