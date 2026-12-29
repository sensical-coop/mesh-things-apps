import { EChartsBarChart } from "@mtt/ui/vendor/evilcharts/charts/echarts-bar-chart";
import type { ReactElement } from "react";
import { accentColors } from "@/features/mesh-network/chart-colors";
import { useFormatters } from "@/hooks/use-formatters";

const ROW_PX = 30;
const MAX_LABEL = 28;

/** Horizontal bars in the order given, the first on top, with a list of the same for screen readers. */
export function RankedBars({
  label,
  measure,
  rows,
  describe,
}: {
  label: string;
  /** What the bars count, as the tooltip names it. */
  measure: string;
  rows: Array<{ key: string; label: string; value: number }>;
  /** A value as the list for screen readers says it. */
  describe: (value: number) => string;
}): ReactElement {
  const { formatValue } = useFormatters();
  return (
    <div className="h-(--chart-height)" style={{ "--chart-height": `${rows.length * ROW_PX + 48}px` }}>
      <ol aria-label={label} className="sr-only">
        {rows.map((row) => (
          <li key={row.key}>{`${row.label}: ${describe(row.value)}`}</li>
        ))}
      </ol>
      <EChartsBarChart
        data={rows}
        config={{ value: { label: measure, colors: accentColors } }}
        xDataKey="label"
        label={label}
        layout="horizontal"
        className="size-full"
      >
        <EChartsBarChart.YAxis
          dataKey="label"
          tickFormatter={(value) => (value.length > MAX_LABEL ? `${value.slice(0, MAX_LABEL - 1)}…` : value)}
        />
        <EChartsBarChart.XAxis tickFormatter={(value) => formatValue(Number(value))} />
        <EChartsBarChart.Grid />
        <EChartsBarChart.Tooltip />
        <EChartsBarChart.Bar dataKey="value" enableHoverHighlight />
      </EChartsBarChart>
    </div>
  );
}
