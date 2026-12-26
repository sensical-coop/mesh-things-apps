import type { DeviceMeasurement, DeviceRead, DeviceTelemetryVariant } from "@mtt/contracts";
import { formatUnit } from "@mtt/domain/measurement/unit";
import { isSilent } from "@mtt/domain/shared/silence";
import { cx } from "@mtt/ui/utils/cx";
import { useState } from "react";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { kpiIconFor } from "@/components/kpi/kpi-icon";
import { kpiPlateClass, kpiShellClass } from "@/components/kpi/kpi-shell";
import { KpiSkeleton } from "@/components/kpi/kpi-skeleton";
import { RelativeTime } from "@/components/relative-time";
import { StatusCopy } from "@/components/status-copy";
import { AlarmBellButton } from "@/features/alarm/ui/alarm-bell-button";
import { LiveLabel } from "@/features/device/ui/live-label";
import { StatsSection } from "@/features/mesh-network/ui/stats-section";
import { useReadingsSeriesQueries } from "@/features/readings/queries";
import { useFormatters } from "@/hooks/use-formatters";
import { useMeasurementName } from "@/hooks/use-measurement-name";
import { channelShortName, isDerivedMeasurement } from "@/lib/measurement";
import { ChannelActionsMenu } from "./channel-actions-menu";
import { ChannelCard } from "./channel-card";
import { ChannelDetail } from "./channel-detail";
import { chartRangeQuery } from "./chart-range";
import { COMPUTED_GROUP, readingStatus } from "./device-detail";
import type { ChartChannelGroup, LatestKpiGroup, NamesByChannel } from "./device-detail";
import { useChartControls } from "./use-chart-controls";

export function DeviceDashboardTab({
  deviceUuid,
  device,
  ready,
  latestPending,
  readAt,
  latestGroups,
  chartChannels,
  chartChannelGroups,
  names,
  modules,
  measurements,
  canEdit,
  canArchive,
}: {
  deviceUuid: string;
  device: DeviceRead | undefined;
  ready: boolean;
  latestPending: boolean;
  /** When the latest readings arrived. */
  readAt: number;
  latestGroups: Array<LatestKpiGroup>;
  chartChannels: Array<string>;
  chartChannelGroups: Array<ChartChannelGroup>;
  names: NamesByChannel;
  /** The device's telemetry variants: the Meshtastic Telemetry module metrics it has sent. */
  modules: Array<DeviceTelemetryVariant>;
  /** The channels it has sent, with their valid ranges. */
  measurements: Array<DeviceMeasurement>;
  canEdit: boolean;
  canArchive: boolean;
}): ReactElement {
  const { formatMessage } = useIntl();
  const { formatValue, formatWhen } = useFormatters();
  const measurementName = useMeasurementName();
  const { range, resolution, agg } = useChartControls();
  const rangeQuery = chartRangeQuery(range);
  const seriesOf = useReadingsSeriesQueries(
    deviceUuid,
    chartChannels.map((channel) => ({ channel, payloadKind: names.get(channel)?.payload_kind })),
    { start: rangeQuery.start, stop: rangeQuery.stop, window: resolution, agg },
    ready,
  );
  const chartedChannels = new Set(chartChannels);
  const limitsByChannel = new Map(
    measurements.map((row) => [
      row.measurement_type.channel,
      { min: row.valid_min ?? null, max: row.valid_max ?? null },
    ]),
  );
  const lastSeenByChannel = new Map(
    measurements.map((row) => [row.measurement_type.channel, row.last_seen ?? undefined]),
  );
  // The channel whose chart dialog is open.
  const [expanded, setExpanded] = useState<string | null>(null);

  // One section per telemetry variant, one card per channel: its latest reading, then the charted ones without one.
  const sections = [...latestGroups.map((group) => group.key), ...chartChannelGroups.map((group) => group.key)]
    .filter((key, index, keys) => keys.indexOf(key) === index)
    .map((key) => {
      const latest = latestGroups.find((group) => group.key === key);
      const charts = chartChannelGroups.find((group) => group.key === key);
      const readings = latest?.readings ?? [];
      const charted = (charts?.channels ?? []).filter((channel) => !readings.some((r) => r.channel === channel));
      return {
        key,
        title: latest?.title ?? charts?.title ?? "",
        readings,
        channels: [...readings.map((reading) => reading.channel), ...charted],
      };
    });

  return (
    <div className="flex flex-col gap-6">
      {latestPending && !sections.length ? (
        <KpiSkeleton
          className="@md/page:grid-cols-2 @3xl/page:grid-cols-3 @5xl/page:grid-cols-4"
          tileClassName="min-h-44"
        />
      ) : null}
      {sections.map((section) => {
        const variant = modules.find((row) =>
          section.key === COMPUTED_GROUP
            ? row.telemetry_variant.payload_kind === "computed:derived"
            : row.telemetry_variant.id === section.key,
        );
        const module = section.key === COMPUTED_GROUP ? undefined : variant?.telemetry_variant;
        // Blueprint outputs are read at no interval of their own, so none of them is late.
        const interval = module
          ? (device?.reading_interval_seconds ?? module.default_reading_interval_seconds)
          : undefined;
        return (
          <StatsSection
            key={section.key}
            title={section.title}
            badge={
              variant?.last_seen ? (
                <>
                  <span className="text-body-2-regular text-text-secondary">
                    <RelativeTime iso={variant.last_seen} />
                  </span>
                  <LiveLabel
                    live={
                      !isSilent(
                        variant.last_seen,
                        device?.reading_interval_seconds ?? variant.telemetry_variant.default_reading_interval_seconds,
                      )
                    }
                  />
                </>
              ) : undefined
            }
            description={module?.description ?? undefined}
          >
            <div
              className="oa-arrive grid gap-3 @md/page:grid-cols-2 @3xl/page:grid-cols-3 @5xl/page:grid-cols-4"
              role="group"
              aria-label={section.title}
            >
              {section.channels.map((channel) => {
                const reading = section.readings.find((r) => r.channel === channel);
                const type = names.get(channel);
                const label = measurementName(channel, type?.display_name);
                const unit = formatUnit(reading?.unit ?? type?.native_unit);
                const limits = limitsByChannel.get(channel) ?? { min: null, max: null };
                const card = {
                  label,
                  value: reading
                    ? `${formatValue(reading.value)}${unit ? ` ${unit}` : ""}`
                    : latestPending
                      ? undefined
                      : formatValue(null),
                  hint: reading ? formatWhen(reading.time) : undefined,
                  icon: kpiIconFor(`${reading?.field_name ?? channelShortName(channel)} ${channel}`),
                  computed: isDerivedMeasurement({ channel }),
                  action:
                    canArchive && device ? (
                      <ChannelActionsMenu device={device} channel={channel} label={label} />
                    ) : canEdit ? (
                      <AlarmBellButton deviceUuid={deviceUuid} channel={channel} label={label} />
                    ) : undefined,
                };
                const charted = chartedChannels.has(channel);
                const series = seriesOf(channel);
                // Until the readings load, or when they don't, nothing is known to be wrong with them.
                const status = readAt ? readingStatus(reading, limits, interval, readAt) : null;
                return (
                  <div key={channel}>
                    <ChannelCard
                      {...card}
                      // How long ago; the detail has the exact time, and a stale card's status already says it.
                      hint={reading && status !== "stale" ? <RelativeTime iso={reading.time} /> : undefined}
                      status={status}
                      time={reading?.time ?? lastSeenByChannel.get(channel)}
                      points={series.points}
                      chartPending={series.isPending}
                      rangeMs={range.spanMs}
                      windowMs={series.windowMs}
                      unit={unit}
                      onExpand={charted ? () => setExpanded(channel) : undefined}
                    />
                    {expanded === channel && charted ? (
                      <ChannelDetail
                        deviceUuid={deviceUuid}
                        channel={channel}
                        payloadKind={type?.payload_kind}
                        label={card.label}
                        value={card.value ?? formatValue(null)}
                        hint={card.hint}
                        unit={unit}
                        limits={limits}
                        icon={card.icon}
                        computed={card.computed}
                        seed={{ range, resolution, agg }}
                        onClose={() => setExpanded(null)}
                      />
                    ) : null}
                  </div>
                );
              })}
            </div>
          </StatsSection>
        );
      })}
      {!latestPending && !sections.length ? (
        // As tall as the row of cards that was loading, so what follows stays put.
        <div className={cx(kpiShellClass, kpiPlateClass, "min-h-44 items-center justify-center")}>
          <StatusCopy>
            {formatMessage({
              id: "page.devices.detail.dashboard.latest.none",
              defaultMessage: "No readings found.",
            })}
          </StatusCopy>
        </div>
      ) : null}
    </div>
  );
}
