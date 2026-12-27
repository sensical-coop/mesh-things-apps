import { formatListFilterValue } from "@mtt/contracts/list-filter";
import type { RadioFilter } from "@/features/device/model";
import type { MeshProblem } from "./model";

/** The id of the Devices tab's table frame, to open the mesh page on it. */
export const MESH_DEVICES_ANCHOR = "mesh-devices";

/** The mesh page's search params that open its Devices tab, filtered as that tab's URL keys say. */
export function meshDevicesSearch({ radio, problem }: { radio?: RadioFilter; problem?: MeshProblem }) {
  return {
    tab: "devices",
    ...(radio ? { radio } : {}),
    ...(problem ? { problem: formatListFilterValue({ operator: "has_any_of", values: [problem] }) } : {}),
  };
}
