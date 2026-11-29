import { EChartsPieChart, type ChartConfig } from "@mtt/ui/components/evilcharts/charts/echarts-pie-chart";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { OTHER_SERIES_COLOR, SERIES_COLORS, TOP_SERIES } from "./series-colors";

export type ShareSlice = { name: string; value: number };

/**
 * The largest `TOP_SERIES` slices in the shared series colours, the rest of `total` as "other".
 * Each legend entry carries its share; the canvas is mirrored as a list for screen readers.
 */
export function ShareDonut({ label, slices, total }: { label: string; slices: ShareSlice[]; total: number }): ReactElement {
  const { formatMessage, formatNumber } = useIntl();
  const top = [...slices].sort((a, b) => b.value - a.value).slice(0, TOP_SERIES);
  const rest = total - top.reduce((sum, slice) => sum + slice.value, 0);
  const rows = [
    ...top.map((slice, index) => ({ ...slice, key: `s${index}`, color: SERIES_COLORS[index]! })),
    ...(rest > 0
      ? [
          {
            key: "other",
            name: formatMessage({ id: "page.meshes.detail.network.trafficChart.other", defaultMessage: "other" }),
            value: rest,
            color: OTHER_SERIES_COLOR,
          },
        ]
      : []),
  ].map((row) => ({
    ...row,
    label: `${row.name} · ${formatNumber(total ? row.value / total : 0, { style: "percent", maximumFractionDigits: 0 })}`,
  }));
  const config: ChartConfig = Object.fromEntries(
    rows.map((row) => [row.key, { label: row.label, colors: { light: [row.color], dark: [row.color] } }]),
  );

  return (
    <div className="h-64">
      <ol aria-label={label} className="sr-only">
        {rows.map((row) => (
          <li key={row.key}>{`${row.label} (${formatNumber(row.value)})`}</li>
        ))}
      </ol>
      <EChartsPieChart data={rows} dataKey="value" nameKey="key" config={config} className="h-full w-full">
        <EChartsPieChart.Legend align="center" verticalAlign="bottom" />
        <EChartsPieChart.Tooltip />
        <EChartsPieChart.Pie innerRadius="55%" outerRadius="80%" paddingAngle={2} cornerRadius={4} />
      </EChartsPieChart>
    </div>
  );
}
