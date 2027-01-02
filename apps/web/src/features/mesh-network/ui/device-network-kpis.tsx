import type { DeviceRead } from "@mtt/contracts";
import { HOUR_MS } from "@mtt/domain/shared/duration";
import {
  RiBroadcastLine,
  RiCheckDoubleLine,
  RiRulerLine,
  RiShareLine,
  RiSignalTowerLine,
  RiStackLine,
} from "@remixicon/react";
import { useMemo } from "react";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { Kpi } from "@/components/kpi/kpi";
import { kpiPlateClass } from "@/components/kpi/kpi-shell";
import { useDeviceTelemetryVariantsQuery } from "@/features/device/queries";
import { useMeshDevicesQuery } from "@/features/mesh/queries";
import { useFormatters } from "@/hooks/use-formatters";
import { deviceNeighbours, expectedPerHour, longestLink, snrGrade } from "../model";
import { useDeviceLinksQuery, useDeviceTrafficQuery } from "../queries";
import { useNodeName } from "../use-node-name";
import { useRadioFormat } from "../use-radio-format";
import { useSnrLimit } from "../use-snr-limit";
import { useStatsRange } from "../use-stats-range";

export function DeviceNetworkKpis({ device }: { device: DeviceRead }): ReactElement {
  const { formatMessage, formatNumber } = useIntl();
  const { formatRatio } = useFormatters();
  const radio = useRadioFormat();
  const limit = useSnrLimit(device);
  const [range] = useStatsRange();
  // Same queries as the frames below, so React Query serves them once.
  const traffic = useDeviceTrafficQuery(device, range);
  const links = useDeviceLinksQuery(device, range);
  const meshDevices = useMeshDevicesQuery(device.mesh_id);
  const variants = useDeviceTelemetryVariantsQuery(device.uuid);
  const neighbours = useMemo(() => deviceNeighbours(links.data ?? [], device.node_id), [links.data, device.node_id]);
  const byNode = useMemo(() => new Map((meshDevices.data ?? []).map((d) => [d.node_id, d])), [meshDevices.data]);
  const nodeName = useNodeName(byNode);
  const dash = formatMessage({ id: "common.format.emDash", defaultMessage: "—" });
  const noTraffic = traffic.isPending ? undefined : dash;
  const noLinks = links.isPending ? undefined : dash;
  const sent = traffic.data?.packets ? traffic.data : null;
  // Hourly stats start at a whole hour, so the figures span from there, not from exactly `range` ago.
  const hours = sent ? Math.max(1, (traffic.dataUpdatedAt - Date.parse(sent.hourly_start)) / HOUR_MS) : 1;
  // Each reported variant is one telemetry packet per publish interval, or per its default when the device sets none.
  const owed = expectedPerHour(
    (variants.data ?? [])
      .filter((v) => v.last_seen)
      .map((v) => device.publish_interval_seconds ?? v.telemetry_variant.default_reading_interval_seconds),
  );
  const telemetry = sent?.ports.find((port) => port.name === "TELEMETRY_APP")?.packets ?? 0;
  const delivered = sent && owed ? telemetry / hours : null;
  const strongest = neighbours[0];
  const bestSnr = strongest ? Math.max(strongest.hears ?? -Infinity, strongest.heardBy ?? -Infinity) : null;
  const furthest = longestLink(neighbours);
  const heardBy = neighbours.filter((n) => n.heardBy != null).length;
  const hears = neighbours.filter((n) => n.hears != null).length;
  const reach = [
    heardBy
      ? formatMessage(
          {
            id: "page.devices.detail.network.kpi.heardBy",
            defaultMessage: "Heard by {count, plural, one {# node} other {# nodes}}",
          },
          { count: heardBy },
        )
      : null,
    hears
      ? formatMessage(
          {
            id: "page.devices.detail.network.kpi.hears",
            defaultMessage: "Hears {count, plural, one {# node} other {# nodes}}",
          },
          { count: hears },
        )
      : null,
  ].filter(Boolean);

  return (
    <div className="oa-arrive grid grid-cols-[repeat(auto-fit,minmax(13rem,1fr))] gap-3" role="group">
      <Kpi
        className={kpiPlateClass}
        icon={RiStackLine}
        label={formatMessage({ id: "page.devices.detail.network.kpi.packets", defaultMessage: "Packets sent" })}
        value={traffic.data ? formatNumber(traffic.data.packets) : noTraffic}
        hint={
          sent
            ? formatMessage(
                { id: "page.devices.detail.network.kpi.packetsHint", defaultMessage: "{rate} per hour" },
                { rate: radio.decimal(sent.packets / hours) },
              )
            : undefined
        }
      />
      <Kpi
        className={kpiPlateClass}
        icon={RiBroadcastLine}
        label={formatMessage({
          id: "page.devices.detail.network.kpi.redundancy",
          defaultMessage: "Gateways per packet",
        })}
        value={sent ? `${radio.decimal(sent.receptions / sent.packets)}×` : noTraffic}
        hint={
          sent
            ? formatMessage(
                {
                  id: "page.devices.detail.network.kpi.redundancyHint",
                  defaultMessage: "{receptions, plural, one {# reception} other {# receptions}} in all",
                },
                { receptions: sent.receptions },
              )
            : undefined
        }
      />
      {delivered != null && owed ? (
        <Kpi
          className={kpiPlateClass}
          icon={RiCheckDoubleLine}
          label={formatMessage({
            id: "page.devices.detail.network.kpi.delivery",
            defaultMessage: "Telemetry delivered",
          })}
          value={formatRatio(Math.min(1, delivered / owed))}
          hint={formatMessage(
            {
              id: "page.devices.detail.network.kpi.deliveryHint",
              defaultMessage: "{got} of the {owed} expected per hour",
            },
            {
              got: radio.decimal(delivered),
              owed: radio.decimal(owed),
            },
          )}
        />
      ) : null}
      <Kpi
        className={kpiPlateClass}
        icon={RiShareLine}
        label={formatMessage({ id: "page.devices.detail.network.kpi.neighbours", defaultMessage: "Neighbors" })}
        value={links.data ? formatNumber(neighbours.length) : noLinks}
        hint={reach.length ? reach.join(" · ") : undefined}
      />
      <Kpi
        className={kpiPlateClass}
        icon={RiSignalTowerLine}
        label={formatMessage({ id: "page.devices.detail.network.kpi.best", defaultMessage: "Best link" })}
        value={bestSnr != null ? radio.snrDb(bestSnr) : noLinks}
        hint={
          strongest && bestSnr != null
            ? formatMessage(
                {
                  id: "page.devices.detail.network.kpi.bestHint",
                  defaultMessage: "{grade, select, good {Good} fair {Fair} other {Weak}}, with {node}",
                },
                { grade: snrGrade(bestSnr, limit), node: nodeName(strongest.node) },
              )
            : undefined
        }
      />
      {furthest ? (
        <Kpi
          className={kpiPlateClass}
          icon={RiRulerLine}
          label={formatMessage({
            id: "page.devices.detail.network.kpi.furthest",
            defaultMessage: "Furthest neighbor",
          })}
          value={radio.km(furthest.distanceKm)}
          hint={nodeName(furthest.node)}
        />
      ) : null}
    </div>
  );
}
