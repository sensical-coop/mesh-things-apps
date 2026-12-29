import { formatUnit } from "@mtt/domain/measurement/unit";
import { useMemo } from "react";
import { useIntl } from "react-intl";
import { ruleLimits } from "@/features/alarm/model";
import { useDeviceAlarmRulesQuery } from "@/features/alarm/queries";
import { useDeviceMeasurementsQuery, useDeviceTelemetryVariantsQuery } from "@/features/device/queries";
import { useLatestReadingsQuery, useReadingsCatalogQuery } from "@/features/readings/queries";
import { useFormatters } from "@/hooks/use-formatters";
import { useMeasurementName } from "@/hooks/use-measurement-name";
import { channelIcon, isChartableMeasurement, isDerivedMeasurement } from "@/lib/measurement";
import { groupChannels } from "./device-detail";
import type { ChannelGroup, ChannelView, NamesByChannel } from "./device-detail";

export type DeviceChannels = {
  names: NamesByChannel;
  groups: Array<ChannelGroup>;
  byChannel: Map<string, ChannelView>;
  pending: boolean;
  /** When the latest readings arrived. */
  readAt: number;
};

/** A device's chartable channels, the ones it has read lately and the ones it has ever sent. */
export function useDeviceChannels(deviceUuid: string): DeviceChannels {
  const { formatMessage } = useIntl();
  const { formatValue } = useFormatters();
  const measurementName = useMeasurementName();
  const catalog = useReadingsCatalogQuery();
  const seen = useDeviceMeasurementsQuery(deviceUuid);
  const rules = useDeviceAlarmRulesQuery(deviceUuid);
  const variants = useDeviceTelemetryVariantsQuery(deviceUuid);
  const latest = useLatestReadingsQuery(deviceUuid);
  const names = useMemo(() => new Map((catalog.data ?? []).map((type) => [type.channel, type])), [catalog.data]);

  const readings = (latest.data?.readings ?? []).filter((reading) => isChartableMeasurement(reading));
  const rows = (seen.data ?? []).filter((row) => isChartableMeasurement(row.measurement_type));
  const readingOf = new Map(readings.map((reading) => [reading.channel, reading]));
  const rowOf = new Map(rows.map((row) => [row.measurement_type.channel, row]));
  const views = [...new Set([...readingOf.keys(), ...rowOf.keys()])].map((channel): ChannelView => {
    const reading = readingOf.get(channel);
    const row = rowOf.get(channel);
    const type = names.get(channel) ?? row?.measurement_type;
    const unit = formatUnit(reading?.unit ?? type?.native_unit);
    return {
      channel,
      label: measurementName(channel, type?.display_name),
      value: reading
        ? `${formatValue(reading.value)}${unit ? ` ${unit}` : ""}`
        : latest.isPending
          ? undefined
          : formatValue(null),
      unit,
      icon: channelIcon(channel),
      limits: ruleLimits(rules.data ?? [], channel),
      computed: isDerivedMeasurement({ channel }),
      payloadKind: type?.payload_kind,
      reading,
      lastSeen: row?.last_seen ?? undefined,
    };
  });
  const groups = groupChannels(
    views,
    new Map((seen.data ?? []).map((row) => [row.measurement_type.channel, row.telemetry_variant_id])),
    variants.data ?? [],
    {
      computed: formatMessage({ id: "page.devices.detail.computedGroup", defaultMessage: "Computed" }),
      other: formatMessage({ id: "page.devices.detail.dashboard.latest.other", defaultMessage: "Other" }),
    },
  );

  return {
    names,
    groups,
    byChannel: new Map(views.map((view) => [view.channel, view])),
    pending: latest.isPending,
    readAt: latest.dataUpdatedAt,
  };
}
