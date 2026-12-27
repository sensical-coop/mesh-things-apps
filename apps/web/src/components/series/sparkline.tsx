import type { Point } from "@mtt/contracts";
import { cx } from "@mtt/ui/utils";
import { EChartsAreaChart } from "@mtt/ui/vendor/evilcharts/charts/echarts-area-chart";
import type { ReactElement } from "react";
import { drawable, seriesConfig, seriesRows, useSeriesTooltip } from "@/components/series/series-data";

/** A series as a bare trend line for a KPI: no axes, no legend, a tooltip on hover. Nothing under two points. */
export function Sparkline({
  points,
  label,
  windowMs,
  unit,
  className = "h-10",
}: {
  points: Array<Point>;
  label: string;
  windowMs: number | null;
  /** Shown after each value in the tooltip. */
  unit?: string | null;
  className?: string;
}): ReactElement | null {
  const tooltip = useSeriesTooltip(unit);
  const data = seriesRows(points, windowMs);
  if (!drawable(data)) {
    return null;
  }

  return (
    <EChartsAreaChart
      data={data}
      config={seriesConfig(label, "var(--oa-primary)")}
      xDataKey="time"
      // The plot keeps 8 px on each side for its dots; the line itself starts and ends with the KPI's text.
      className={cx("-mx-2 w-[calc(100%+1rem)]", className)}
      curveType="monotone"
      animation={false}
      timeAxis
    >
      <EChartsAreaChart.Tooltip {...tooltip} />
      <EChartsAreaChart.Area dataKey="value" variant="gradient" strokeVariant="solid" strokeWidth={1.5} />
    </EChartsAreaChart>
  );
}
