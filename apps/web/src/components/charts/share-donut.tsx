import { RollingNumber } from "@mtt/ui/components/rolling-number";
import { EChartsPieChart } from "@mtt/ui/vendor/evilcharts/charts/echarts-pie-chart";
import type { ChartConfig } from "@mtt/ui/vendor/evilcharts/charts/echarts-pie-chart";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { useFormatters } from "@/hooks/use-formatters";
import { OTHER_SERIES_COLOR, SERIES_COLORS, TOP_SERIES } from "./series-colors";

export type ShareSlice = { name: string; value: number };

/**
 * The largest `TOP_SERIES` slices in the shared series colours, the rest of `total` as "other":
 * a donut with the total in its hole, beside a list of each slice's count and share.
 */
export function ShareDonut({
  label,
  unit,
  slices,
  total,
}: {
  label: string;
  /** What `total` counts, shown under it in the hole. */
  unit: string;
  slices: Array<ShareSlice>;
  total: number;
}): ReactElement {
  const { formatMessage, formatNumber } = useIntl();
  const { formatRatio } = useFormatters();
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
  ];
  const config: ChartConfig = Object.fromEntries(
    rows.map((row) => [row.key, { label: row.name, colors: { light: [row.color], dark: [row.color] } }]),
  );

  return (
    // Sized by its panel, not the viewport: a one-third column keeps the donut beside a legend that fits.
    <div className="@container">
      <div className="flex flex-col items-center gap-6 @sm:flex-row @lg:gap-8">
        <div className="relative size-36 shrink-0 @lg:size-48" aria-hidden>
          <EChartsPieChart data={rows} dataKey="value" nameKey="key" config={config} className="size-full">
            <EChartsPieChart.Tooltip />
            <EChartsPieChart.Pie innerRadius="68%" outerRadius="96%" paddingAngle={2} cornerRadius={4} />
          </EChartsPieChart>
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-title-3-medium text-text-primary tabular-nums">
              <RollingNumber text={formatNumber(total)} />
            </span>
            <span className="text-caption-1-regular text-text-tertiary">{unit}</span>
          </div>
        </div>
        <ol aria-label={label} className="flex w-full min-w-0 flex-col gap-2.5">
          {rows.map((row) => (
            <li key={row.key} className="flex items-center gap-3 text-body-2-regular">
              <span
                className="size-2.5 shrink-0 rounded-full bg-(--swatch)"
                style={{ "--swatch": row.color }}
                aria-hidden
              />
              <span className="min-w-0 flex-1 truncate text-text-primary" title={row.name}>
                {row.name}
              </span>
              <span className="text-text-tertiary tabular-nums">
                <RollingNumber text={formatNumber(row.value)} />
              </span>
              <span className="w-10 text-right text-body-2-medium text-text-primary tabular-nums">
                <RollingNumber text={formatRatio(total ? row.value / total : 0)} />
              </span>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}
