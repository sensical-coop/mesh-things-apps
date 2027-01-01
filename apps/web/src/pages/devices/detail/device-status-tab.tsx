import type { DeviceQualityResponse } from "@mtt/contracts";
import { formatNodeId } from "@mtt/domain/device/NodeId";
import { Frame, FrameDescription, FrameHeader, FramePanel, FrameTitle } from "@mtt/ui/vendor/reui/frame";
import { RiCheckboxCircleLine, RiHashtag, RiPulseLine, RiTimeLine } from "@remixicon/react";
import { legacyCreateColumnHelper } from "@tanstack/react-table/legacy";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { DataTable } from "@/components/data-table";
import { DetailItem } from "@/components/detail-item";
import { HintTooltip } from "@/components/hint-tooltip";
import { ListFrame } from "@/components/list-frame";
import { SkeletonRows } from "@/components/skeleton-rows";
import { StatusCopy } from "@/components/status-copy";
import { useDeviceAlarmRulesQuery } from "@/features/alarm/queries";
import { useRuleCondition } from "@/features/alarm/use-rule-condition";
import { deviceTitle } from "@/features/device/model";
import type { DeviceQueryResult } from "@/features/device/queries";
import { DeviceBlockedLabel } from "@/features/device/ui/blocked-label";
import { DeviceLocationFrame } from "@/features/device/ui/location-frame";
import { DeviceProtocolBadge } from "@/features/device/ui/protocol-badge";
import type { ReadingsQualityQueryResult } from "@/features/readings/queries";
import { useFormatters } from "@/hooks/use-formatters";
import { useMeasurementName } from "@/hooks/use-measurement-name";
import type { NamesByChannel } from "./device-detail";

type QualityChannel = DeviceQualityResponse["channels"][number];

const col = legacyCreateColumnHelper<QualityChannel>();

/** How the device did over the last 24 hours, channel by channel, then who it is and where. */
export function DeviceStatusTab({
  device,
  quality,
  names,
  canEdit,
}: {
  device: DeviceQueryResult;
  quality: ReadingsQualityQueryResult;
  names: NamesByChannel;
  canEdit: boolean;
}): ReactElement {
  const { formatMessage, formatNumber } = useIntl();
  const { formatRatio, formatSecondsAsHms, formatWhen } = useFormatters();
  const measurementName = useMeasurementName();
  const ruleCondition = useRuleCondition();
  const rules = useDeviceAlarmRulesQuery(device.data?.uuid ?? "", Boolean(device.data));
  const silences = rules.data?.filter((rule) => rule.detector === "absence");
  const dash = formatMessage({ id: "common.format.emDash", defaultMessage: "—" });
  const observed = device.data?.protocol_mismatch ? device.data.observed_protocol : null;
  const coordinate = (value: number) => formatNumber(value, { maximumFractionDigits: 5 });
  const samples = (value: number | null) => (value == null ? dash : formatNumber(value));
  const qualityColumns = [
    col.accessor((row) => measurementName(row.channel, names.get(row.channel)?.display_name), {
      id: "channel",
      header: formatMessage({ id: "page.devices.detail.quality.columns.channel", defaultMessage: "Channel" }),
      size: 200,
      meta: { icon: RiHashtag },
    }),
    col.accessor("completeness_ratio", {
      header: formatMessage({ id: "page.devices.detail.quality.columns.complete", defaultMessage: "Complete" }),
      meta: { icon: RiCheckboxCircleLine, align: "end" },
      cell: (info) => <span className="tabular-nums">{formatRatio(info.getValue())}</span>,
    }),
    col.accessor((row) => row.observed, {
      id: "observed",
      header: formatMessage({ id: "page.devices.detail.quality.columns.observed", defaultMessage: "Observed" }),
      meta: { icon: RiPulseLine, align: "end" },
      cell: (info) => (
        <span className="text-text-secondary tabular-nums">
          {samples(info.row.original.observed)} / {samples(info.row.original.expected)}
        </span>
      ),
    }),
    col.accessor("largest_gap_seconds", {
      header: formatMessage({ id: "page.devices.detail.quality.columns.largestGap", defaultMessage: "Largest gap" }),
      meta: { icon: RiTimeLine, align: "end" },
      cell: (info) => <span className="text-text-secondary tabular-nums">{formatSecondsAsHms(info.getValue())}</span>,
    }),
  ];
  return (
    <>
      <ListFrame
        heading="h2"
        title={formatMessage({ id: "page.devices.detail.quality.title", defaultMessage: "Quality" })}
        description={formatMessage({
          id: "page.devices.detail.quality.descriptionByChannel",
          defaultMessage: "Last 24 hours",
        })}
      >
        {quality.error ? (
          <div className="p-4">
            <StatusCopy>
              {formatMessage({
                id: "page.devices.detail.quality.error",
                defaultMessage: "We couldn't load the quality figures. Try again in a moment.",
              })}
            </StatusCopy>
          </div>
        ) : null}
        {quality.data || quality.isPending ? (
          <DataTable
            id="device-quality"
            data={quality.data?.channels}
            columns={qualityColumns}
            getRowId={(row) => row.channel}
            empty={formatMessage({
              id: "page.devices.detail.quality.noChannels",
              defaultMessage: "No quality channels yet.",
            })}
          />
        ) : null}
      </ListFrame>
      <div className="grid gap-6 @4xl/page:grid-cols-2">
        <Frame className="shadow-card">
          <FrameHeader>
            <FrameTitle className="flex items-center gap-2">
              {formatMessage({ id: "page.devices.detail.identity.title", defaultMessage: "Identity" })}
              {device.data && !device.data.is_allowed ? <DeviceBlockedLabel /> : null}
            </FrameTitle>
            {device.error ? (
              <FrameDescription>
                {formatMessage({
                  id: "page.devices.detail.identity.error",
                  defaultMessage: "We couldn't find this device.",
                })}
              </FrameDescription>
            ) : null}
          </FrameHeader>
          <FramePanel className="flex-1">
            {device.isPending ? <SkeletonRows rows={4} /> : null}
            {device.data ? (
              <dl className="oa-arrive grid gap-3 @sm:grid-cols-2">
                <DetailItem
                  label={formatMessage({ id: "page.devices.detail.identity.nodeId", defaultMessage: "Node ID" })}
                  value={
                    <HintTooltip
                      hint={formatMessage(
                        { id: "page.devices.detail.identity.nodeIdDecimal", defaultMessage: "Decimal: {id}" },
                        { id: String(device.data.node_id) },
                      )}
                    >
                      <span className="font-mono">{formatNodeId(device.data.node_id, "hex")}</span>
                    </HintTooltip>
                  }
                />
                {device.data.label && device.data.label.trim() !== deviceTitle(device.data) ? (
                  <DetailItem
                    label={formatMessage({ id: "page.devices.detail.identity.label", defaultMessage: "Label" })}
                    value={device.data.label}
                  />
                ) : null}
                <DetailItem
                  label={formatMessage({ id: "page.devices.detail.identity.hardware", defaultMessage: "Hardware" })}
                  value={
                    device.data.hardware_type ??
                    formatMessage({ id: "page.devices.detail.identity.unknownHardware", defaultMessage: "Unknown" })
                  }
                />
                <DetailItem
                  label={formatMessage({ id: "page.devices.detail.identity.protocol", defaultMessage: "Protocol" })}
                  value={
                    <HintTooltip
                      hint={
                        device.data.protocol_mismatch
                          ? [
                              formatMessage({
                                id: "page.devices.detail.identity.protocolMismatch",
                                defaultMessage:
                                  "Some of this device's readings can't be decoded with the mesh protocol.",
                              }),
                              observed && device.data.observed_protocol_at
                                ? formatMessage(
                                    {
                                      id: "page.devices.detail.identity.protocolObserved",
                                      defaultMessage:
                                        "{version, select, unsupported {No supported version can decode them} other {They need Meshtastic {version}}}. Last seen {when}.",
                                    },
                                    { version: observed, when: formatWhen(device.data.observed_protocol_at) },
                                  )
                                : null,
                            ]
                              .filter(Boolean)
                              .join(" ")
                          : formatMessage({
                              id: "page.devices.detail.identity.protocolMatches",
                              defaultMessage: "Same as its mesh.",
                            })
                      }
                    >
                      <span className="inline-flex flex-wrap items-center gap-2">
                        {formatMessage(
                          { id: "page.devices.detail.identity.protocolValue", defaultMessage: "Meshtastic {version}" },
                          { version: device.data.protocol },
                        )}
                        <DeviceProtocolBadge device={device.data} />
                      </span>
                    </HintTooltip>
                  }
                />
                <DetailItem
                  label={formatMessage({ id: "page.devices.detail.identity.firmware", defaultMessage: "Firmware" })}
                  value={
                    device.data.firmware_version ? (
                      <HintTooltip
                        hint={
                          device.data.firmware_seen_at
                            ? formatMessage(
                                { id: "page.devices.detail.identity.firmwareSeen", defaultMessage: "Reported {when}" },
                                { when: formatWhen(device.data.firmware_seen_at) },
                              )
                            : undefined
                        }
                      >
                        <span className="font-mono">{device.data.firmware_version}</span>
                      </HintTooltip>
                    ) : (
                      <HintTooltip
                        hint={formatMessage({
                          id: "page.devices.detail.identity.noFirmwareHint",
                          defaultMessage: "Only devices with their own MQTT uplink and map reports send it.",
                        })}
                      >
                        {formatMessage({
                          id: "page.devices.detail.identity.noFirmware",
                          defaultMessage: "Not reported",
                        })}
                      </HintTooltip>
                    )
                  }
                />
                {device.data.region || device.data.modem_preset ? (
                  <DetailItem
                    label={formatMessage({
                      id: "page.devices.detail.identity.radio",
                      defaultMessage: "Region / preset",
                    })}
                    value={
                      <span className="font-mono">
                        {device.data.region ?? "—"} / {device.data.modem_preset ?? "—"}
                      </span>
                    }
                  />
                ) : null}
                <DetailItem
                  label={formatMessage({
                    id: "page.devices.detail.identity.readPublish",
                    defaultMessage: "Read / publish",
                  })}
                  value={`${formatSecondsAsHms(device.data.reading_interval_seconds)} / ${formatSecondsAsHms(device.data.publish_interval_seconds)}`}
                />
                {device.data.archive_enabled !== undefined ? (
                  <DetailItem
                    label={formatMessage({ id: "page.devices.detail.identity.archive", defaultMessage: "S3 storage" })}
                    value={
                      device.data.archive_enabled
                        ? device.data.archive_enabled_at
                          ? formatMessage(
                              { id: "page.devices.detail.identity.archiveSince", defaultMessage: "On since {when}" },
                              { when: formatWhen(device.data.archive_enabled_at) },
                            )
                          : formatMessage({ id: "page.devices.detail.identity.archiveOn", defaultMessage: "On" })
                        : formatMessage({ id: "page.devices.detail.identity.archiveOff", defaultMessage: "Off" })
                    }
                  />
                ) : null}
                {silences ? (
                  <DetailItem
                    label={formatMessage({
                      id: "page.devices.detail.identity.absence",
                      defaultMessage: "Silence alarms",
                    })}
                    value={
                      silences.length
                        ? silences
                            .map((rule) =>
                              rule.is_enabled
                                ? ruleCondition(rule)
                                : formatMessage(
                                    {
                                      id: "page.devices.detail.identity.absencePaused",
                                      defaultMessage: "{condition} (paused)",
                                    },
                                    { condition: ruleCondition(rule) },
                                  ),
                            )
                            .join(", ")
                        : formatMessage({ id: "page.devices.detail.identity.absenceOff", defaultMessage: "Off" })
                    }
                  />
                ) : null}
                {device.data.discovered_at ? (
                  <DetailItem
                    label={formatMessage({
                      id: "page.devices.detail.identity.firstHeard",
                      defaultMessage: "First heard",
                    })}
                    value={formatWhen(device.data.discovered_at)}
                  />
                ) : null}
                <DetailItem
                  label={formatMessage({
                    id: "page.devices.detail.identity.coordinates",
                    defaultMessage: "Coordinates",
                  })}
                  value={
                    device.data.latitude != null && device.data.longitude != null
                      ? `${coordinate(device.data.latitude)}, ${coordinate(device.data.longitude)}${
                          device.data.location_overridden
                            ? ` (${formatMessage({
                                id: "page.devices.detail.identity.overridden",
                                defaultMessage: "overridden",
                              })})`
                            : ""
                        }`
                      : formatMessage({
                          id: "page.devices.detail.identity.noCoordinates",
                          defaultMessage: "No coordinates",
                        })
                  }
                />
                <DetailItem
                  label={formatMessage({ id: "page.devices.detail.identity.updated", defaultMessage: "Last changed" })}
                  value={formatWhen(device.data.updated_at)}
                />
              </dl>
            ) : null}
          </FramePanel>
        </Frame>
        <DeviceLocationFrame device={device.data} pending={device.isPending} canEdit={canEdit} />
      </div>
    </>
  );
}
