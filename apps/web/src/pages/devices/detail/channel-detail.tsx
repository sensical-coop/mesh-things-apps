import { useLocale } from "@mtt/features/locale/use-locale";
import { RollingNumber } from "@mtt/ui/components/rolling-number";
import { Button } from "@mtt/ui/vendor/boardui/base/buttons/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@mtt/ui/vendor/shadcn/dialog";
import { RiArrowGoBackLine, RiZoomOutLine } from "@remixicon/react";
import type { RemixiconComponentType } from "@remixicon/react";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { ComputedLabel } from "@/components/computed-label";
import { SeriesPlot } from "@/components/series/series-plot";
import { limitsLabel } from "@/components/series/value-limits";
import type { ValueLimits } from "@/components/series/value-limits";
import { SkeletonBlock } from "@/components/skeleton-block";
import { StatusCopy } from "@/components/status-copy";
import { useReadingsSeriesQueries } from "@/features/readings/queries";
import { useFormatters } from "@/hooks/use-formatters";
import { asNumber } from "@/lib/format";
import { chartRangeQuery, zoomInRange, zoomOutRange } from "./chart-range";
import type { DeviceChartRange } from "./chart-range";
import { DeviceChartRangePicker } from "./chart-range-picker";
import { CHART_AGG_OPTIONS, zoomResolution } from "./chart-resolution";
import type { ChartAgg } from "./chart-resolution";
import { DeviceChartResolutionPicker } from "./chart-resolution-picker";
import { useChartControls } from "./use-chart-controls";
import type { ChartControls } from "./use-chart-controls";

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
  limits,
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
  /** The channel's valid range, drawn on the chart. */
  limits: ValueLimits;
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

  const withUnit = (n: number | string) => `${typeof n === "number" ? formatValue(n) : n}${unit ? ` ${unit}` : ""}`;
  const validRange = limitsLabel(limits, formatValue);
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
        if (!next) {
          onClose();
        }
      }}
    >
      <DialogContent
        closeLabel={formatMessage({ id: "page.devices.detail.dashboard.collapse", defaultMessage: "Close chart" })}
        className="max-h-[90dvh] max-w-[min(96vw,72rem)] overflow-y-auto"
      >
        <div className="flex flex-wrap items-start justify-between gap-3 sm:pe-10">
          <DialogHeader className="min-w-0 max-sm:pe-10">
            <div className="flex min-w-0 items-center gap-2">
              <Icon className="size-5 shrink-0 text-foreground-icon-tertiary" aria-hidden />
              <DialogTitle className="min-w-0 truncate">{label}</DialogTitle>
              {computed ? <ComputedLabel /> : null}
            </div>
            <DialogDescription className="tabular-nums">{hint ? `${value} · ${hint}` : value}</DialogDescription>
          </DialogHeader>

          <div className="-my-0.5 flex flex-wrap items-center gap-2 sm:justify-end">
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
                {formatMessage({
                  id: "page.devices.detail.dashboard.zoomReset",
                  defaultMessage: "Back to the dashboard range",
                })}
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

        {values.length ? (
          <dl
            className="flex flex-wrap gap-x-8 gap-y-2 transition-opacity aria-busy:opacity-60"
            aria-busy={series.isStale}
          >
            {CHART_AGG_OPTIONS.map((option) => (
              <div key={option.value} className="flex flex-col">
                <dt className="text-caption-1-regular text-text-secondary">
                  {formatMessage({ id: option.messageId, defaultMessage: option.label })}
                </dt>
                <dd className="text-body-medium text-text-primary tabular-nums">
                  <RollingNumber text={withUnit(totals[option.value])} />
                </dd>
              </div>
            ))}
            {validRange ? (
              <div className="flex flex-col">
                <dt className="text-caption-1-regular text-text-secondary">
                  {formatMessage({ id: "page.devices.detail.variants.columns.range", defaultMessage: "Valid range" })}
                </dt>
                <dd className="text-body-medium text-text-primary tabular-nums">{withUnit(validRange)}</dd>
              </div>
            ) : null}
          </dl>
        ) : null}

        {series.isPending ? (
          <SkeletonBlock className="h-80" />
        ) : series.error ? (
          <StatusCopy>
            {formatMessage({
              id: "page.devices.detail.dashboard.history.seriesError",
              defaultMessage: "This series did not load.",
            })}
          </StatusCopy>
        ) : points.length ? (
          <div className="transition-opacity aria-busy:opacity-60" aria-busy={series.isStale}>
            <SeriesPlot
              points={points}
              seriesLabel={label}
              windowMs={series.windowMs}
              unit={unit}
              computed={computed}
              className="h-80 w-full"
              legend={false}
              fitY
              limits={limits}
              onZoom={(from, to) => zoomTo(zoomInRange(new Date(from), new Date(to), locale))}
            />
          </div>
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
