import {
  RiBaseStationLine,
  RiForbidLine,
  RiGitBranchLine,
  RiSoundModuleLine,
  RiTimeLine,
  RiVolumeMuteLine,
} from "@remixicon/react";
import type { RemixiconComponentType } from "@remixicon/react";
import type { MeshProblem } from "./model";

export const MESH_PROBLEM_ICONS: Record<MeshProblem, RemixiconComponentType> = {
  gatewaysDown: RiBaseStationLine,
  wentQuiet: RiVolumeMuteLine,
  mismatched: RiGitBranchLine,
  offPreset: RiSoundModuleLine,
  blocked: RiForbidLine,
  longSilent: RiTimeLine,
};
