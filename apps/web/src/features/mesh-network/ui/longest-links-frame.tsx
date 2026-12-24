import { EChartsBarChart } from "@mtt/ui/vendor/evilcharts/charts/echarts-bar-chart";
import type { ChartConfig } from "@mtt/ui/vendor/evilcharts/charts/echarts-bar-chart";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { PanelFrame } from "@/components/panel-frame";
import { StatusCopy } from "@/components/status-copy";
import type { LinkPair } from "../model";

const LONGEST_LINKS = 10;
const ROW_PX = 30;
const MAX_LABEL = 28;
const ACCENT = "var(--color-accent-500)";

/** The furthest direct links as horizontal bars, longest on top. */
export function LongestLinksFrame({
  pairs,
  nodeName,
}: {
  pairs: Array<LinkPair>;
  nodeName: (node: number) => string;
}): ReactElement {
  const { formatMessage, formatNumber } = useIntl();
  const title = formatMessage({ id: "page.meshes.detail.network.longest.title", defaultMessage: "Longest links" });
  const config = {
    km: {
      label: formatMessage({ id: "page.meshes.detail.network.longest.distance", defaultMessage: "Distance (km)" }),
      colors: { light: [ACCENT], dark: [ACCENT] },
    },
  } satisfies ChartConfig;
  // pairLinks sorts longest first, and the chart draws its first row on top.
  const rows = pairs
    .filter((pair) => pair.distanceKm != null)
    .slice(0, LONGEST_LINKS)
    .map((pair) => ({
      key: pair.key,
      label: `${nodeName(pair.a)} ↔ ${nodeName(pair.b)}`,
      km: Math.round(pair.distanceKm! * 10) / 10,
    }));

  return (
    <PanelFrame
      title={title}
      description={formatMessage({
        id: "page.meshes.detail.network.longest.description",
        defaultMessage: "Straight-line distance between nodes that heard each other directly.",
      })}
    >
      {rows.length ? (
        <div className="h-(--chart-height)" style={{ "--chart-height": `${rows.length * ROW_PX + 48}px` }}>
          <ol aria-label={title} className="sr-only">
            {rows.map((row) => (
              <li key={row.key}>{`${row.label}: ${formatNumber(row.km)} km`}</li>
            ))}
          </ol>
          <EChartsBarChart
            data={rows}
            config={config}
            xDataKey="label"
            label={title}
            layout="horizontal"
            className="size-full"
          >
            <EChartsBarChart.YAxis
              dataKey="label"
              tickFormatter={(value) => (value.length > MAX_LABEL ? `${value.slice(0, MAX_LABEL - 1)}…` : value)}
            />
            <EChartsBarChart.XAxis />
            <EChartsBarChart.Grid />
            <EChartsBarChart.Tooltip />
            <EChartsBarChart.Bar dataKey="km" enableHoverHighlight />
          </EChartsBarChart>
        </div>
      ) : (
        <StatusCopy>
          {formatMessage({
            id: "page.meshes.detail.network.links.noPositions",
            defaultMessage: "Links are drawn once both of their nodes have a position.",
          })}
        </StatusCopy>
      )}
    </PanelFrame>
  );
}
