import { Button } from "@mtt/ui/components/base/buttons/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@mtt/ui/components/ui/dialog";
import { useLocale } from "@mtt/ui/hooks/use-locale";
import { RiArrowGoBackLine, RiZoomOutLine, type RemixiconComponentType } from "@remixicon/react";
import { type ReactElement } from "react";
import { useIntl } from "react-intl";
import { ComputedFlag } from "@/components/computed-flag";
import { parseWindowMs } from "@/components/series/fill-gaps";
import { SeriesPlot } from "@/components/series/series-plot";
import { SkeletonRows } from "@/components/skeleton-rows";
import { StatusCopy } from "@/components/status-copy";
import { useReadingsSeriesQueries } from "@/features/readings/queries";
import { useFormatters } from "@/hooks/use-formatters";
import { asNumber } from "@/lib/format";
import { chartRangeQuery, zoomInRange, zoomOutRange, type DeviceChartRange } from "./chart-range";
import { CHART_AGG_OPTIONS, zoomResolution, type ChartAgg } from "./chart-resolution";
import { DeviceChartRangePicker } from "./chart-range-picker";
import { DeviceChartResolutionPicker } from "./chart-resolution-picker";
import { useChartControls, type ChartControls } from "./use-chart-controls";

/**
 * A dashboard card opened in a dialog: the channel's chart large, with its own range, bucket and aggregate,
 * drag-to-zoom, and the min/max/mean of what it shows. Starts from the dashboard's controls; mounted per open.
 */
export function ChannelDetail({
  deviceUuid,
  channel,
  payloadKind,
  label,
  value,
  hint,
  unit,
  icon: Icon,
  computed,
  seed,
  onClose,
}: {
  deviceUuid: string;
  channel: string;
  /** The channel's family, read whole like the dashboard reads it, so the dialog opens on its cached series. */
  payloadKind?: string;
  label: string;
  value: string;
  hint?: string;
  unit?: string | null;
  icon: RemixiconComponentType;
  computed: boolean;
  seed: Pick<ChartControls, "range" | "resolution" | "agg">;
  onClose: () => void;
}): ReactElement {
  const { formatMessage } = useIntl();
  const { formatValue } = useFormatters();
  const [locale] = useLocale();
  const { range, setRange, resolution, setResolution, agg, setAgg } = useChartControls(seed);
  const rangeQuery = chartRangeQuery(range);
  const series = useReadingsSeriesQueries(
    deviceUuid,
    [{ channel, payloadKind }],
    { start: rangeQuery.start, stop: rangeQuery.stop, window: resolution, agg },
    true,
  )(channel);
  const points = series.points ?? [];
  const values = points.map((point) => asNumber(point.value)).filter((v): v is number => v !== null);

  function zoomTo(next: DeviceChartRange) {
    setRange(next);
    setResolution(zoomResolution(next.spanMs) ?? resolution);
  }

  const withUnit = (n: number) => `${formatValue(n)}${unit ? ` ${unit}` : ""}`;
  // Over the buckets on screen, named like the aggregates they mirror; shown only when there are values.
  const totals: Record<ChartAgg, number> = {
    min: Math.min(...values),
    max: Math.max(...values),
    mean: values.reduce((sum, v) => sum + v, 0) / values.length,
  };

  return (
    <Dialog
      open
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
    >
      <DialogContent
        closeLabel={formatMessage({ id: "page.devices.detail.dashboard.collapse", defaultMessage: "Close chart" })}
        className="max-h-[90dvh] max-w-[min(96vw,72rem)] overflow-y-auto"
      >
        <div className="flex flex-wrap items-start justify-between gap-3 pe-10">
          <DialogHeader className="min-w-0">
            <div className="flex min-w-0 items-center gap-2">
              <Icon className="size-5 shrink-0 text-foreground-icon-tertiary" aria-hidden />
              <DialogTitle className="min-w-0 truncate">{label}</DialogTitle>
              {computed ? <ComputedFlag /> : null}
            </div>
            <DialogDescription className="tabular-nums">{hint ? `${value} · ${hint}` : value}</DialogDescription>
          </DialogHeader>

          <div className="flex flex-wrap items-center justify-end gap-2">
            {range !== seed.range ? (
              <Button
                type="button"
                size="xs"
                variant="secondary"
                leadingIcon={RiArrowGoBackLine}
                onClick={() => {
                  setRange(seed.range);
                  setResolution(seed.resolution);
                }}
              >
                {formatMessage({ id: "page.devices.detail.dashboard.zoomReset", defaultMessage: "Back to the dashboard range" })}
              </Button>
            ) : null}
            <Button
              type="button"
              size="xs"
              variant="secondary"
              leadingIcon={RiZoomOutLine}
              onClick={() => zoomTo(zoomOutRange(range, new Date(), locale))}
            >
              {formatMessage({ id: "page.devices.detail.dashboard.zoomOut", defaultMessage: "Zoom out" })}
            </Button>
            <DeviceChartRangePicker value={range} onChange={setRange} />
            <DeviceChartResolutionPicker
              spanMs={range.spanMs}
              resolution={resolution}
              onResolutionChange={setResolution}
              agg={agg}
              onAggChange={setAgg}
            />
          </div>
        </div>

        <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-2">
          {values.length ? (
            <dl className="flex flex-wrap gap-x-8 gap-y-2">
              {CHART_AGG_OPTIONS.map((option) => (
                <div key={option.value} className="flex flex-col">
                  <dt className="text-caption-1-regular text-text-secondary">
                    {formatMessage({ id: option.messageId, defaultMessage: option.label })}
                  </dt>
                  <dd className="tabular-nums text-body-medium text-text-primary">{withUnit(totals[option.value])}</dd>
                </div>
              ))}
            </dl>
          ) : null}
          <p className="text-caption-1-regular text-text-tertiary sm:ms-auto">
            {formatMessage({ id: "page.devices.detail.dashboard.zoomHint", defaultMessage: "Drag across the chart to zoom in" })}
          </p>
        </div>

        {series.isPending ? (
          <div className="h-80" aria-hidden>
            <SkeletonRows rows={8} />
          </div>
        ) : series.error ? (
          <StatusCopy>
            {formatMessage({ id: "page.devices.detail.dashboard.history.seriesError", defaultMessage: "This series did not load." })}
          </StatusCopy>
        ) : points.length ? (
          <SeriesPlot
            points={points}
            seriesLabel={label}
            windowMs={parseWindowMs(resolution)}
            unit={unit}
            computed={computed}
            className="h-80 w-full"
            legend={false}
            fitY
            onZoom={(from, to) => zoomTo(zoomInRange(new Date(from), new Date(to), locale))}
          />
        ) : (
          <StatusCopy>
            {formatMessage({
              id: "page.devices.detail.dashboard.history.noPoints",
              defaultMessage: "No points in this range for this channel.",
            })}
          </StatusCopy>
        )}
      </DialogContent>
    </Dialog>
  );
}
