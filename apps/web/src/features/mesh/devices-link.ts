import type { RadioFilter } from "@/features/device/model";
import { formatUrlFilter } from "@/lib/filter-url";
import type { ListFilter } from "@/lib/list-filter";
import type { MeshProblem } from "./model";

/** The mesh page's tabs, as its `tab` URL key names them. */
export const MESH_TABS = ["overview", "devices", "traffic", "topology"] as const;
type MeshTab = (typeof MESH_TABS)[number];

/** The Devices tab's filter by a problem: its field and its URL key. */
export const PROBLEM_FIELD = "problem";

/** The id of the Devices tab's table frame, to open the mesh page on it. */
export const MESH_DEVICES_ANCHOR = "mesh-devices";

export function problemFilter(problem: MeshProblem): ListFilter {
  return { field: PROBLEM_FIELD, operator: "has_any_of", values: [problem] };
}

/** The mesh page's search params that open its Devices tab. */
export function meshDevicesSearch({ radio, problem }: { radio?: RadioFilter; problem?: MeshProblem }) {
  return {
    tab: "devices" satisfies MeshTab,
    ...(radio ? { radio } : {}),
    ...(problem ? { [PROBLEM_FIELD]: formatUrlFilter(problemFilter(problem)) } : {}),
  };
}
