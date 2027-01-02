import type { Alarm, AlarmRule, DeviceRead } from "@mtt/contracts";
import { formatNodeId } from "@mtt/domain/device/NodeId";
import { formatUnit } from "@mtt/domain/measurement/unit";
import { useLocale } from "@mtt/features/locale/use-locale";
import { HeatCalendar } from "@mtt/ui/vendor/beui/heat-calendar";
import { Button } from "@mtt/ui/vendor/boardui/base/buttons/button";
import {
  RiAlarmWarningLine,
  RiCpuLine,
  RiErrorWarningLine,
  RiInformationLine,
  RiPulseLine,
  RiText,
  RiTimeLine,
} from "@remixicon/react";
import { legacyCreateColumnHelper } from "@tanstack/react-table/legacy";
import { useMemo, useState } from "react";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { DataTable } from "@/components/data-table";
import { HintTooltip } from "@/components/hint-tooltip";
import { ListFrame } from "@/components/list-frame";
import { LoadError } from "@/components/load-error";
import { RowLink } from "@/components/row-link";
import { SegmentedFilter } from "@/components/segmented-filter";
import { SkeletonBlock } from "@/components/skeleton-block";
import { SmartFilterToolbar } from "@/components/smart-filter-toolbar";
import { StateLabel } from "@/components/state-label";
import { StatsSection } from "@/components/stats-section";
import { alarmDetail, eventsRange } from "@/features/alarm/model";
import type { DaySpan } from "@/features/alarm/model";
import { useAlarmDaysQuery, useAlarmEventsQuery } from "@/features/alarm/queries";
import { AlarmChannelLabel } from "@/features/alarm/ui/alarm-channel-label";
import { SeverityLabel } from "@/features/alarm/ui/severity-label";
import { useAlarmFilterSpecs } from "@/features/alarm/use-alarm-filter-specs";
import type { AlarmFilterRow } from "@/features/alarm/use-alarm-filter-specs";
import { deviceTitle } from "@/features/device/model";
import { useReadingsCatalogQuery } from "@/features/readings/queries";
import { useDetectorName } from "@/hooks/use-detector-name";
import { useFormatters } from "@/hooks/use-formatters";
import { useMeasurementName } from "@/hooks/use-measurement-name";
import { useSmartFilters } from "@/hooks/use-smart-filters";
import { formatDays, formatWhenZoned } from "@/lib/format";
import { routes } from "@/router";

type EventRow = AlarmFilterRow & { id: string; alarm: Alarm; ruleName: string; unit: string };

const REPEATS = ["all", "new"] as const;
const col = legacyCreateColumnHelper<EventRow>();

export type AlarmHistoryProps = {
  meshId: string;
  /** These and the rules name what alarmed, once they load. */
  devices: ReadonlyArray<DeviceRead> | undefined;
  rules: ReadonlyArray<AlarmRule> | undefined;
};

/** How many alarms a mesh raised each day of a year, and below them the alarms of the days picked. */
export function AlarmHistory({ meshId, devices, rules }: AlarmHistoryProps): ReactElement {
  const { formatMessage } = useIntl();
  const [locale] = useLocale();
  const { formatWhen, formatValue, formatRatio, formatSecondsAsHms } = useFormatters();
  const detectorName = useDetectorName();
  const measurementName = useMeasurementName();
  const [span, setSpan] = useState<DaySpan | null>(null);
  const [repeats, setRepeats] = useState<(typeof REPEATS)[number]>("all");

  // Not the rules: they no longer have a channel whose alarms were all deleted.
  const catalog = useReadingsCatalogQuery();
  const days = useAlarmDaysQuery(meshId);
  const range = eventsRange(span, days.data?.listed_since ?? "");
  const events = useAlarmEventsQuery(meshId, range, { newOnly: repeats === "new" });
  const counts = useMemo(() => new Map(days.data?.days.map(({ date, alarms }) => [date, alarms])), [days.data]);
  const firstDay = days.data?.days[0]?.date;

  const rows = useMemo<Array<EventRow>>(() => {
    const names = new Map(devices?.map((device) => [device.uuid, deviceTitle(device)]));
    const types = new Map(catalog.data?.map((type) => [type.channel, type]));
    const ruleNames = new Map(rules?.map(({ id, name }) => [id, name]));
    return (events.data?.pages ?? [])
      .flatMap((page) => page.alarms)
      .map((alarm) => {
        const type = alarm.channel ? types.get(alarm.channel) : undefined;
        return {
          id: [alarm.time, alarm.node_id, alarm.channel, alarm.detector, alarm.source, alarm.rule_id].join("|"),
          alarm,
          deviceName:
            names.get(alarm.device_uuid ?? "") ?? (alarm.node_id === null ? "" : formatNodeId(alarm.node_id, "hex")),
          channelName: alarm.channel
            ? measurementName(alarm.channel, type?.display_name)
            : formatMessage({ id: "page.alarms.list.wholeDevice", defaultMessage: "Whole device" }),
          ruleName: ruleNames.get(alarm.rule_id ?? "") ?? "",
          detector: alarm.detector,
          severity: alarm.severity,
          unit: formatUnit(type?.native_unit),
        };
      });
  }, [events.data, devices, rules, catalog.data, measurementName, formatMessage]);
  const filters = useSmartFilters<AlarmFilterRow>({ specs: useAlarmFilterSpecs() });
  const shown = rows.filter(filters.matches);
  const dash = (
    <span className="text-text-tertiary">{formatMessage({ id: "common.format.emDash", defaultMessage: "—" })}</span>
  );

  function detailText({ alarm, unit }: EventRow): string {
    const detail = alarmDetail(alarm);
    const reading = (value: number) => (unit ? `${formatValue(value)} ${unit}` : formatValue(value));
    switch (detail.kind) {
      case "silence":
        return formatMessage(
          { id: "page.alarms.list.detail.silence", defaultMessage: "Silent for {duration}" },
          { duration: formatSecondsAsHms(detail.seconds) },
        );
      case "gap":
        return formatMessage(
          { id: "page.alarms.list.detail.gap", defaultMessage: "No readings for {duration}" },
          { duration: formatSecondsAsHms(detail.seconds) },
        );
      case "received":
        return formatMessage(
          { id: "page.alarms.list.detail.received", defaultMessage: "{ratio} of its readings received" },
          { ratio: formatRatio(detail.ratio) },
        );
      case "stuck":
        return formatMessage(
          { id: "page.alarms.list.detail.stuck", defaultMessage: "Stuck at {value}" },
          { value: reading(detail.value) },
        );
      case "reading":
        return formatMessage(
          { id: "page.alarms.list.detail.reading", defaultMessage: "Read {value}" },
          { value: reading(detail.value) },
        );
      case "message":
        return alarm.message;
    }
  }

  const columns = [
    col.accessor((row) => row.alarm.time, {
      id: "time",
      header: formatMessage({ id: "page.alarms.list.columns.time", defaultMessage: "Time" }),
      size: 170,
      meta: { icon: RiTimeLine },
      cell: ({ row: { original } }) => (
        <time
          dateTime={original.alarm.time}
          title={formatWhenZoned(original.alarm.time, locale)}
          className="whitespace-nowrap tabular-nums"
        >
          {formatWhen(original.alarm.time)}
        </time>
      ),
    }),
    col.accessor("deviceName", {
      header: formatMessage({ id: "page.alarms.list.columns.device", defaultMessage: "Device" }),
      size: 170,
      meta: { icon: RiCpuLine },
      cell: ({ row: { original } }) =>
        original.alarm.device_uuid ? (
          <RowLink to={routes.device} params={{ deviceUuid: original.alarm.device_uuid }}>
            {original.deviceName}
          </RowLink>
        ) : (
          original.deviceName
        ),
    }),
    col.accessor("channelName", {
      header: formatMessage({ id: "page.alarms.list.columns.channel", defaultMessage: "Channel" }),
      size: 190,
      meta: { icon: RiPulseLine },
      cell: ({ row: { original } }) => (
        <AlarmChannelLabel channel={original.alarm.channel} name={original.channelName} />
      ),
    }),
    col.accessor("ruleName", {
      header: formatMessage({ id: "page.alarms.list.columns.name", defaultMessage: "Name" }),
      size: 150,
      meta: { icon: RiText },
      cell: ({ getValue }) => getValue() || dash,
    }),
    col.accessor((row) => detectorName(row.alarm.detector), {
      id: "detector",
      header: formatMessage({ id: "page.alarms.list.columns.detector", defaultMessage: "Detector" }),
      size: 130,
      meta: { icon: RiAlarmWarningLine },
      cell: ({ getValue }) => <StateLabel>{getValue()}</StateLabel>,
    }),
    col.accessor("severity", {
      header: formatMessage({ id: "page.alarms.list.columns.severity", defaultMessage: "Severity" }),
      size: 130,
      meta: { icon: RiErrorWarningLine },
      cell: ({ row: { original } }) => (original.severity ? <SeverityLabel severity={original.severity} /> : dash),
    }),
    col.display({
      id: "detail",
      header: formatMessage({ id: "page.alarms.list.columns.detail", defaultMessage: "Details" }),
      meta: { icon: RiInformationLine },
      cell: ({ row: { original } }) => {
        const text = detailText(original);
        return (
          <HintTooltip hint={text === original.alarm.message ? undefined : original.alarm.message}>{text}</HintTooltip>
        );
      },
    }),
  ];

  const countText = (count: number) =>
    formatMessage(
      {
        id: "page.alarms.list.calendar.count",
        defaultMessage: "{count, plural, =0 {No alarms} one {# alarm} other {# alarms}}",
      },
      { count },
    );
  const empty =
    range === null
      ? formatMessage({
          id: "page.alarms.list.empty.notKept",
          defaultMessage: "Each alarm is stored for 30 days. For older dates, only the daily count is stored.",
        })
      : filters.active && rows.length
        ? formatMessage(
            {
              id: "page.alarms.list.empty.filtered",
              defaultMessage: "None of the {count, number} alarms loaded match these filters.",
            },
            { count: rows.length },
          )
        : span
          ? formatMessage({ id: "page.alarms.list.empty.days", defaultMessage: "No alarms on the selected days." })
          : formatMessage({ id: "page.alarms.list.empty.recent", defaultMessage: "No alarms in the last 30 days." });

  return (
    <>
      <StatsSection
        title={formatMessage({ id: "page.alarms.list.calendar.title", defaultMessage: "Alarms per day" })}
        description={formatMessage({
          id: "page.alarms.list.calendar.description",
          defaultMessage: "Dates are in UTC.",
        })}
      >
        {days.isPending ? <SkeletonBlock className="h-36" /> : null}
        <LoadError query={days}>
          {formatMessage({
            id: "page.alarms.list.calendar.error",
            defaultMessage: "We couldn't load the daily counts.",
          })}
        </LoadError>
        {days.data ? (
          <HeatCalendar
            label={formatMessage({ id: "page.alarms.list.calendar.title", defaultMessage: "Alarms per day" })}
            counts={counts}
            since={firstDay && firstDay < days.data.listed_since ? firstDay : days.data.listed_since}
            today={days.data.generated_at.slice(0, 10)}
            value={span}
            onChange={setSpan}
            locale={locale}
            labels={{
              count: countText,
              noRecord: formatMessage({ id: "page.alarms.list.calendar.noRecord", defaultMessage: "No record" }),
              less: formatMessage({ id: "page.alarms.list.calendar.less", defaultMessage: "Fewer" }),
              more: formatMessage({ id: "page.alarms.list.calendar.more", defaultMessage: "More" }),
              level: (level) =>
                formatMessage(
                  {
                    id: "page.alarms.list.calendar.level",
                    defaultMessage: "{level, plural, =0 {Show days without alarms} other {Show days of level # of 4}}",
                  },
                  { level },
                ),
            }}
          />
        ) : null}
      </StatsSection>
      <ListFrame
        heading="h2"
        fill
        title={formatMessage({ id: "page.alarms.list.events.title", defaultMessage: "Alarm events" })}
        description={
          span
            ? formatMessage(
                { id: "page.alarms.list.events.days", defaultMessage: "{days} (UTC). Times are in your time zone." },
                { days: formatDays(span.start, span.stop, locale) },
              )
            : formatMessage({ id: "page.alarms.list.events.recent", defaultMessage: "Last 30 days" })
        }
        action={
          span ? (
            <Button type="button" size="xs" variant="secondary" onClick={() => setSpan(null)}>
              {formatMessage({ id: "page.alarms.list.events.reset", defaultMessage: "Show last 30 days" })}
            </Button>
          ) : undefined
        }
        toolbar={
          <>
            <SmartFilterToolbar filters={filters} />
            <SegmentedFilter
              label={formatMessage({ id: "page.alarms.list.repeats.label", defaultMessage: "Repeated alarms" })}
              options={REPEATS}
              optionLabels={{
                all: formatMessage({ id: "page.alarms.list.repeats.all", defaultMessage: "All" }),
                new: formatMessage({ id: "page.alarms.list.repeats.new", defaultMessage: "Without repeats" }),
              }}
              value={repeats}
              onChange={setRepeats}
            />
          </>
        }
      >
        <DataTable
          id="alarm-events"
          query={range ? events : undefined}
          loadError={formatMessage({
            id: "page.alarms.list.events.error",
            defaultMessage: "We couldn't load the alarms.",
          })}
          data={events.data || range === null ? shown : undefined}
          columns={columns}
          getRowId={(row) => row.id}
          pageResetKey={`${JSON.stringify(range)}${repeats}${filters.appliedKey}`}
          empty={empty}
        />
        {events.hasNextPage && range ? (
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-separator-border px-4 py-3">
            <p className="text-body-regular text-text-secondary">
              {formatMessage(
                {
                  id: "page.alarms.list.events.loaded",
                  defaultMessage: "Showing the {count, number} most recent alarms.",
                },
                { count: rows.length },
              )}
            </p>
            <Button
              type="button"
              size="xs"
              variant="secondary"
              disabled={events.isFetchingNextPage}
              onClick={() => void events.fetchNextPage()}
            >
              {formatMessage({ id: "page.alarms.list.events.older", defaultMessage: "Load older" })}
            </Button>
          </div>
        ) : null}
      </ListFrame>
    </>
  );
}
