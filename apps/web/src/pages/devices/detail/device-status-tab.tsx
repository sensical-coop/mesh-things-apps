import type { DeviceQualityResponse } from "@mtt/contracts";
import { formatNodeId } from "@mtt/domain/device/NodeId";
import { DataTable } from "@mtt/ui/components/data-table";
import { Chip } from "@mtt/ui/vendor/boardui/base/badges/chip";
import { Frame, FrameDescription, FrameHeader, FramePanel, FrameTitle } from "@mtt/ui/vendor/reui/frame";
import { RiCheckboxCircleLine, RiHashtag, RiPulseLine, RiTimeLine } from "@remixicon/react";
import { legacyCreateColumnHelper } from "@tanstack/react-table/legacy";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import type { IntlShape } from "react-intl";
import { DetailItem } from "@/components/detail-item";
import { Flag } from "@/components/flag";
import { HintTooltip } from "@/components/hint-tooltip";
import { ListFrame } from "@/components/list-frame";
import { SkeletonRows } from "@/components/skeleton-rows";
import { StatusCopy } from "@/components/status-copy";
import { deviceTitle } from "@/features/device/model";
import type { DeviceQueryResult } from "@/features/device/queries";
import { DeviceAllowedBadge } from "@/features/device/ui/allowed-badge";
import { DeviceLocationFrame } from "@/features/device/ui/location-frame";
import type { ReadingsQualityQueryResult } from "@/features/readings/queries";
import { useDataTableLabels } from "@/hooks/use-data-table-labels";
import { useFormatters } from "@/hooks/use-formatters";
import { useMeasurementName } from "@/hooks/use-measurement-name";
import type { NamesByChannel } from "./device-detail";
import { DeviceStatusKpis } from "./device-status-kpis";

type QualityChannel = DeviceQualityResponse["channels"][number];

const col = legacyCreateColumnHelper<QualityChannel>();

/** Who the device is and where, then how complete each of its channels was over the last 24 hours. */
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
  const tableLabels = useDataTableLabels();
  const dash = formatMessage({ id: "common.format.emDash", defaultMessage: "—" });
  const observed = device.data?.protocol_mismatch ? device.data.observed_protocol : null;
  const coordinate = (value: number) => formatNumber(value, { maximumFractionDigits: 5 });
  const qualityColumns = [
    col.accessor((row) => measurementName(row.channel, names.get(row.channel)?.display_name), {
      id: "channel",
      header: formatMessage({ id: "page.devices.detail.quality.columns.channel", defaultMessage: "Channel" }),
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
          {info.row.original.observed ?? dash} / {info.row.original.expected ?? dash}
        </span>
      ),
    }),
    col.accessor("largest_gap_seconds", {
      header: formatMessage({ id: "page.devices.detail.quality.columns.largestGap", defaultMessage: "Largest gap" }),
      meta: { icon: RiTimeLine, align: "end" },
      cell: (info) => (
        <span className="text-text-secondary tabular-nums">{formatGapShort(info.getValue(), formatMessage)}</span>
      ),
    }),
  ];
  return (
    <>
      <DeviceStatusKpis device={device.data} quality={quality.data} />
      <div className="grid gap-6 @4xl/page:grid-cols-2">
        <Frame className="shadow-card">
          <FrameHeader>
            <FrameTitle className="flex items-center gap-2">
              {formatMessage({ id: "page.devices.detail.identity.title", defaultMessage: "Identity" })}
              {device.data ? <DeviceAllowedBadge allowed={device.data.is_allowed} /> : null}
            </FrameTitle>
            {device.isPending || device.error ? (
              <FrameDescription>
                {device.isPending
                  ? formatMessage({
                      id: "page.devices.detail.identity.loading",
                      defaultMessage: "Loading this registration.",
                    })
                  : formatMessage({
                      id: "page.devices.detail.identity.error",
                      defaultMessage: "This device is not in the inventory.",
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
                                  "Some of this device's readings do not decode with its mesh's protocol.",
                              }),
                              observed && device.data.observed_protocol_at
                                ? formatMessage(
                                    {
                                      id: "page.devices.detail.identity.protocolObserved",
                                      defaultMessage:
                                        "{version, select, unsupported {No supported version decodes them} other {They need Meshtastic {version}}}; last seen {when}.",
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
                      <Flag
                        on={!device.data.protocol_mismatch}
                        yes={formatMessage(
                          { id: "page.devices.detail.identity.protocolValue", defaultMessage: "Meshtastic {version}" },
                          { version: device.data.protocol },
                        )}
                        no={formatMessage(
                          { id: "page.devices.detail.identity.protocolValue", defaultMessage: "Meshtastic {version}" },
                          { version: device.data.protocol },
                        )}
                        onColor="lime"
                        offColor="rose"
                      />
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
                        <Chip variant="subtle" color="neutral" className="font-mono">
                          {device.data.firmware_version}
                        </Chip>
                      </HintTooltip>
                    ) : (
                      <HintTooltip
                        hint={formatMessage({
                          id: "page.devices.detail.identity.noFirmwareHint",
                          defaultMessage: "Only a device with its own MQTT uplink and map reports sends it.",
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
                {device.data.absence_detection_enabled !== undefined ? (
                  <DetailItem
                    label={formatMessage({
                      id: "page.devices.detail.identity.absence",
                      defaultMessage: "Absence alarm",
                    })}
                    value={
                      device.data.absence_detection_enabled
                        ? formatMessage({ id: "page.devices.detail.identity.absenceOn", defaultMessage: "On" })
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
      <ListFrame
        heading="h2"
        title={formatMessage({ id: "page.devices.detail.quality.title", defaultMessage: "Quality" })}
        description={formatMessage({
          id: "page.devices.detail.quality.descriptionByChannel",
          defaultMessage: "Last 24 hours",
        })}
      >
        {quality.isPending ? (
          <div className="p-4">
            <SkeletonRows rows={3} />
          </div>
        ) : null}
        {quality.error ? (
          <div className="p-4">
            <StatusCopy>
              {formatMessage({
                id: "page.devices.detail.quality.error",
                defaultMessage: "Quality didn't load. Try again shortly.",
              })}
            </StatusCopy>
          </div>
        ) : null}
        {quality.data ? (
          <DataTable
            data={quality.data.channels}
            columns={qualityColumns}
            getRowId={(row) => row.channel}
            {...tableLabels}
            empty={formatMessage({
              id: "page.devices.detail.quality.noChannels",
              defaultMessage: "No quality channels yet.",
            })}
          />
        ) : null}
      </ListFrame>
    </>
  );
}

function formatGapShort(seconds: number | null, formatMessage: IntlShape["formatMessage"]): string {
  if (seconds == null || !Number.isFinite(seconds)) {
    return formatMessage({ id: "common.format.emDash", defaultMessage: "—" });
  }
  if (seconds < 60) {
    return formatMessage(
      { id: "page.devices.detail.quality.gapSeconds", defaultMessage: "{count}s" },
      { count: Math.round(seconds) },
    );
  }
  return formatMessage(
    { id: "page.devices.detail.quality.gapMinutes", defaultMessage: "{count} min" },
    { count: Math.round(seconds / 60) },
  );
}
