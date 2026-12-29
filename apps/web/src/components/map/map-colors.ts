import { useMemo } from "react";
import { tokenColor } from "@/lib/token-color";

/** The colours maps and canvas charts paint with, as concrete values MapLibre and ECharts can read. */
export function useMapColors() {
  return useMemo(
    () => ({
      accent: tokenColor("--oa-primary", "#ff495f"),
      cluster: tokenColor("--color-neutral-500", "#737373"),
      route: tokenColor("--color-cyan-500", "#06b6d4"),
      routeLight: tokenColor("--color-cyan-200", "#a5f3fc"),
      signal: {
        good: tokenColor("--color-status-lime-fill", "#84cc16"),
        fair: tokenColor("--color-status-orange-fill", "#fb923c"),
        weak: tokenColor("--color-status-rose-fill", "#f43f5e"),
      },
    }),
    [],
  );
}
