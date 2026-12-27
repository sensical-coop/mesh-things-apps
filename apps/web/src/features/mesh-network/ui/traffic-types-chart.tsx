import type { MeshStatsResponse } from "@mtt/contracts";
import { useMemo } from "react";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { TOP_SERIES } from "@/components/charts/series-colors";
import { PanelFrame } from "@/components/panel-frame";
import { StatusCopy } from "@/components/status-copy";
import { useSilenceNote } from "@/features/mesh-network/use-silence-note";
import { stackedTraffic, statsTimeRange, trafficSilences } from "../model";
import { TrafficPlot } from "./traffic-plot";

/** Receptions over time, stacked by payload kind, so a peak shows what caused it. */
export function TrafficTypesChart({ stats }: { stats: MeshStatsResponse }): ReactElement {
  const { formatMessage } = useIntl();
  const { series, rows, causes } = useMemo(() => {
    const stacked = stackedTraffic(stats, TOP_SERIES);
    return { ...stacked, causes: trafficSilences(stacked, stats) };
  }, [stats]);
  const silenceNote = useSilenceNote(causes);

  const title = formatMessage({
    id: "page.meshes.detail.network.trafficChart",
    defaultMessage: "Receptions over time",
  });

  return (
    <PanelFrame
      title={title}
      description={formatMessage(
        {
          id: "page.meshes.detail.network.trafficChart.hint",
          defaultMessage: "Per {window}, by packet type.",
        },
        { window: stats.window },
      )}
    >
      {rows.length < 2 ? (
        <StatusCopy>
          {formatMessage({
            id: "page.meshes.detail.network.trafficChart.few",
            defaultMessage: "Too few points in this range to draw a chart.",
          })}
        </StatusCopy>
      ) : (
        <TrafficPlot series={series} rows={rows} timeRange={statsTimeRange(stats)} label={title} note={silenceNote} />
      )}
    </PanelFrame>
  );
}
