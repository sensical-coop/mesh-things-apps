import { EChartsBarChart, type ChartConfig } from "@mtt/ui/components/evilcharts/charts/echarts-bar-chart";
import type { ReactElement } from "react";

export type RankedBarDatum = {
  name: string;
  value: number;
  /** The value as read out to screen readers. */
  display: string;
};

const ROW_HEIGHT = 28;
// Long device names would squeeze the bars; the tooltip still shows the whole name.
const MAX_TICK_LENGTH = 18;
const ACCENT = "var(--color-accent-500)";

/** Horizontal bars in the order given; the canvas is mirrored as a list for screen readers. */
export function RankedBarChart({
  label,
  valueLabel,
  rows,
}: {
  label: string;
  /** Names the value in the tooltip. */
  valueLabel: string;
  rows: RankedBarDatum[];
}): ReactElement {
  const config = { value: { label: valueLabel, colors: { light: [ACCENT], dark: [ACCENT] } } } satisfies ChartConfig;

  return (
    <div style={{ height: rows.length * ROW_HEIGHT }}>
      <ol aria-label={label} className="sr-only">
        {rows.map((row, index) => (
          <li key={index}>{`${row.name}: ${row.display}`}</li>
        ))}
      </ol>
      <EChartsBarChart data={rows} config={config} xDataKey="name" layout="horizontal" className="h-full w-full">
        <EChartsBarChart.YAxis
          dataKey="name"
          tickFormatter={(value) => (value.length > MAX_TICK_LENGTH ? `${value.slice(0, MAX_TICK_LENGTH - 1)}…` : value)}
        />
        <EChartsBarChart.Tooltip />
        <EChartsBarChart.Bar dataKey="value" />
      </EChartsBarChart>
    </div>
  );
}
