import { EChartsBarChart } from "@mtt/ui/vendor/evilcharts/charts/echarts-bar-chart";
import type { ChartConfig } from "@mtt/ui/vendor/evilcharts/charts/echarts-bar-chart";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { PanelFrame } from "@/components/panel-frame";

export type HistogramColumn = {
  key: string;
  /** Under the column; kept short (a lower bound, a hop count). */
  tick: string;
  /** The whole bucket, for the tooltip and screen readers. */
  label: string;
  value: number;
};

// Ticks under at most this many columns, so each one keeps its room.
const MAX_TICKS = 7;
const ACCENT = "var(--color-accent-500)";
export const accentColors = { light: [ACCENT], dark: [ACCENT] };

/** Counts per bucket as columns, every bucket in order so empty ones show as gaps. */
export function HistogramPanel({
  title,
  hint,
  valueLabel,
  columns,
}: {
  title: string;
  hint: string;
  /** Names the count in the tooltip. */
  valueLabel: string;
  columns: Array<HistogramColumn>;
}): ReactElement {
  const { formatNumber } = useIntl();
  const tickEvery = Math.ceil(columns.length / MAX_TICKS);
  const config = { value: { label: valueLabel, colors: accentColors } } satisfies ChartConfig;

  return (
    <PanelFrame title={title} description={hint}>
      <div className="h-40">
        <ol aria-label={title} className="sr-only">
          {columns.map((column) => (
            <li key={column.key}>{`${column.label}: ${formatNumber(column.value)}`}</li>
          ))}
        </ol>
        <EChartsBarChart data={columns} config={config} xDataKey="label" label={title} className="size-full">
          <EChartsBarChart.XAxis
            dataKey="label"
            tickFormatter={(_, index) => (index % tickEvery === 0 ? (columns[index]?.tick ?? "") : "")}
          />
          <EChartsBarChart.Tooltip />
          <EChartsBarChart.Bar dataKey="value" />
        </EChartsBarChart>
      </div>
    </PanelFrame>
  );
}
