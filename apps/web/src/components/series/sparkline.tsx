import type { Point } from "@mtt/contracts";
import { cx } from "@mtt/ui/utils";
import { EChartsAreaChart } from "@mtt/ui/vendor/evilcharts/charts/echarts-area-chart";
import type { ChartConfig } from "@mtt/ui/vendor/evilcharts/charts/echarts-area-chart";
import type { ReactElement } from "react";
import { fillTimeGaps } from "@/components/series/fill-gaps";
import { useFormatters } from "@/hooks/use-formatters";
import { asNumber } from "@/lib/format";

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
  const { formatValue, formatWhen } = useFormatters();
  const data = fillTimeGaps(
    points.map((point) => ({ time: point.time, value: asNumber(point.value) })),
    windowMs,
  );
  if (data.filter((row) => row.value !== null).length < 2) {
    return null;
  }
  const config: ChartConfig = {
    value: { label, colors: { light: ["var(--oa-primary)"], dark: ["var(--oa-primary)"] } },
  };

  return (
    <EChartsAreaChart
      data={data}
      config={config}
      xDataKey="time"
      // The plot keeps 8 px on each side for its dots; the line itself starts and ends with the KPI's text.
      className={cx("-mx-2 w-[calc(100%+1rem)]", className)}
      curveType="monotone"
      animation={false}
      timeAxis
    >
      <EChartsAreaChart.Tooltip
        labelFormatter={(value) => formatWhen(value)}
        valueFormatter={(value) => `${formatValue(value)}${unit ? ` ${unit}` : ""}`}
      />
      <EChartsAreaChart.Area dataKey="value" variant="gradient" strokeVariant="solid" strokeWidth={1.5} />
    </EChartsAreaChart>
  );
}
