import { useEffect, useState } from "react";
import { defaultChartRange, windowForSpanMs } from "./chart-range";
import type { DeviceChartRange } from "./chart-range";
import { availableResolutions } from "./chart-resolution";
import type { ChartAgg } from "./chart-resolution";

export type ChartControls = {
  range: DeviceChartRange;
  setRange: (range: DeviceChartRange) => void;
  resolution: string;
  setResolution: (resolution: string) => void;
  agg: ChartAgg;
  setAgg: (agg: ChartAgg) => void;
};

/** Range, bucket and aggregate for a set of reading charts, seeded from `initial` (else the last 24 hours). */
export function useChartControls(initial?: Pick<ChartControls, "range" | "resolution" | "agg">): ChartControls {
  const [range, setRange] = useState<DeviceChartRange>(() => initial?.range ?? defaultChartRange());
  const [resolution, setResolution] = useState(() => initial?.resolution ?? windowForSpanMs(range.spanMs));
  const [agg, setAgg] = useState<ChartAgg>(initial?.agg ?? "mean");

  // The resolution ladder is bounded by the selected range (so a 30-day range
  // can't be asked for at 1-minute buckets); when the range grows/shrinks past
  // what the current resolution supports, fall back to that range's default.
  useEffect(() => {
    if (!availableResolutions(range.spanMs).some((option) => option.value === resolution)) {
      setResolution(windowForSpanMs(range.spanMs));
    }
  }, [range.spanMs, resolution]);

  return { range, setRange, resolution, setResolution, agg, setAgg };
}
