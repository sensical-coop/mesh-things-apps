import { parseAsStringLiteral, useQueryState } from "nuqs";
import { MESH_STATS_RANGES } from "./model";

/** The stats range, in the URL so the Traffic and Topology tabs share it. */
export function useStatsRange() {
  return useQueryState("range", parseAsStringLiteral(MESH_STATS_RANGES).withDefault("24h"));
}
