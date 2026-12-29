import type { DeviceRead } from "@mtt/contracts";
import { cx } from "@mtt/ui/utils";
import { useState } from "react";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { DialogPresence } from "@/components/dialog-presence";
import { kpiPlateClass, kpiShellClass } from "@/components/kpi/kpi-shell";
import { KpiSkeleton } from "@/components/kpi/kpi-skeleton";
import { RelativeTime } from "@/components/relative-time";
import { StatsSection } from "@/components/stats-section";
import { StatusCopy } from "@/components/status-copy";
import { AlarmBellButton } from "@/features/alarm/ui/alarm-bell-button";
import { heardState, readingInterval } from "@/features/device/model";
import { LiveLabel } from "@/features/device/ui/live-label";
import { useReadingsSeriesQueries } from "@/features/readings/queries";
import { ChannelActionsMenu } from "./channel-actions-menu";
import { ChannelCard } from "./channel-card";
import { ChannelDetail } from "./channel-detail";
import { chartRangeQuery } from "./chart-range";
import { COMPUTED_GROUP, readingStatus } from "./device-detail";
import { DEFAULT_CHART_CONTROLS } from "./use-chart-controls";
import type { DeviceChannels } from "./use-device-channels";

export function DeviceDashboardTab({
  deviceUuid,
  device,
  channels,
  canEdit,
  canArchive,
}: {
  deviceUuid: string;
  device: DeviceRead | undefined;
  channels: DeviceChannels;
  canEdit: boolean;
  canArchive: boolean;
}): ReactElement {
  const { formatMessage } = useIntl();
  const { range, resolution, agg } = DEFAULT_CHART_CONTROLS;
  const rangeQuery = chartRangeQuery(range);
  const views = channels.groups.flatMap((group) => group.channels);
  const seriesOf = useReadingsSeriesQueries(
    deviceUuid,
    views.map(({ channel, payloadKind }) => ({ channel, payloadKind })),
    { start: rangeQuery.start, stop: rangeQuery.stop, window: resolution, agg },
    Boolean(device),
  );
  const [expanded, setExpanded] = useState<string | null>(null);

  return (
    <div className="flex flex-col gap-6">
      {channels.pending && !channels.groups.length ? (
        <KpiSkeleton
          className="@md/page:grid-cols-2 @3xl/page:grid-cols-3 @5xl/page:grid-cols-4"
          tileClassName="min-h-44"
        />
      ) : null}
      {channels.groups.map((group) => {
        const { variant } = group;
        const own = group.key === COMPUTED_GROUP ? undefined : variant?.telemetry_variant;
        // Blueprint outputs are read at no interval of their own, so none of them is late.
        const interval = own && readingInterval(device, own);
        return (
          <StatsSection
            key={group.key}
            title={group.title}
            badge={
              variant?.last_seen ? (
                <>
                  <span className="text-body-2-regular text-text-secondary">
                    <RelativeTime iso={variant.last_seen} />
                  </span>
                  <LiveLabel
                    state={heardState(variant.last_seen, readingInterval(device, variant.telemetry_variant))}
                  />
                </>
              ) : undefined
            }
            description={own?.description ?? undefined}
          >
            <div
              className="oa-arrive grid gap-3 @md/page:grid-cols-2 @3xl/page:grid-cols-3 @5xl/page:grid-cols-4"
              role="group"
              aria-label={group.title}
            >
              {group.channels.map((view) => {
                const { channel, label, reading } = view;
                const series = seriesOf(channel);
                // Until the readings load, or when they don't, nothing is known to be wrong with them.
                const status = channels.readAt ? readingStatus(reading, view.limits, interval, channels.readAt) : null;
                return (
                  <div key={channel}>
                    <ChannelCard
                      label={label}
                      value={view.value}
                      icon={view.icon}
                      computed={view.computed}
                      action={
                        canArchive && device ? (
                          <ChannelActionsMenu device={device} channel={channel} label={label} />
                        ) : canEdit && device?.is_allowed ? (
                          <AlarmBellButton device={device} channel={channel} label={label} />
                        ) : undefined
                      }
                      // How long ago; the detail has the exact time, and a stale card's status already says it.
                      hint={reading && status !== "stale" ? <RelativeTime iso={reading.time} /> : undefined}
                      status={status}
                      time={reading?.time ?? view.lastSeen}
                      points={series.points}
                      chartPending={series.isPending}
                      rangeMs={range.spanMs}
                      windowMs={series.windowMs}
                      unit={view.unit}
                      onExpand={() => setExpanded(channel)}
                    />
                    <DialogPresence>
                      {expanded === channel ? (
                        <ChannelDetail deviceUuid={deviceUuid} view={view} onClose={() => setExpanded(null)} />
                      ) : null}
                    </DialogPresence>
                  </div>
                );
              })}
            </div>
          </StatsSection>
        );
      })}
      {!channels.pending && !channels.groups.length ? (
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
