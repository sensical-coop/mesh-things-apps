import { useState } from "react";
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

const defaultRange = defaultChartRange();

/** What every dashboard chart shows: the last 24 hours, in the bucket and aggregate the channel dialog opens on. */
export const DEFAULT_CHART_CONTROLS: Pick<ChartControls, "range" | "resolution" | "agg"> = {
  range: defaultRange,
  resolution: windowForSpanMs(defaultRange.spanMs),
  agg: "mean",
};

/** Range, bucket and aggregate for the channel chart, starting from `DEFAULT_CHART_CONTROLS`. */
export function useChartControls(): ChartControls {
  const [range, setRange] = useState(DEFAULT_CHART_CONTROLS.range);
  const [chosen, setResolution] = useState(DEFAULT_CHART_CONTROLS.resolution);
  const [agg, setAgg] = useState(DEFAULT_CHART_CONTROLS.agg);

  // The resolution ladder is bounded by the selected range (so a 30-day range can't be asked for at
  // 1-minute buckets); a range past what the chosen resolution supports uses its own default.
  const resolution = availableResolutions(range.spanMs).some((option) => option.value === chosen)
    ? chosen
    : windowForSpanMs(range.spanMs);

  return { range, setRange, resolution, setResolution, agg, setAgg };
}
