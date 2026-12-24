import type { DeviceRead } from "@mtt/contracts";
import {
  RiBroadcastLine,
  RiCheckDoubleLine,
  RiRulerLine,
  RiShareLine,
  RiSignalTowerLine,
  RiStackLine,
} from "@remixicon/react";
import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { Kpi } from "@/components/kpi/kpi";
import { kpiPlateClass } from "@/components/kpi/kpi-shell";
import { deviceTitle } from "@/features/device/model";
import { useDeviceTelemetryVariantsQuery } from "@/features/device/queries";
import { useMeshDevicesQuery } from "@/features/mesh/queries";
import { meshRepository } from "@/features/mesh/repository";
import { readingsRepository } from "@/features/readings/repository";
import { useFormatters } from "@/hooks/use-formatters";
import { deviceNeighbours, expectedPerHour, LINK_WINDOWS, nodeHex, snrGrade } from "../model";
import { useStatsRange } from "./stats-range-bar";

const HOUR_MS = 3_600_000;

/** A device's range on the radio at a glance: what it sent, how many gateways hear it, its best and furthest link. */
export function DeviceNetworkKpis({ device }: { device: DeviceRead }): ReactElement {
  const { formatMessage, formatNumber } = useIntl();
  const { formatRatio } = useFormatters();
  const [range] = useStatsRange();
  // Same queries as the frames below, so React Query serves them once.
  const traffic = useQuery(readingsRepository.deviceTraffic(device.uuid, { range }));
  const links = useQuery(
    meshRepository.links(device.mesh_id, { since: LINK_WINDOWS[range], node_id: String(device.node_id) }),
  );
  const meshDevices = useMeshDevicesQuery(device.mesh_id);
  const variants = useDeviceTelemetryVariantsQuery(device.uuid);
  const neighbours = useMemo(() => deviceNeighbours(links.data ?? [], device.node_id), [links.data, device.node_id]);
  const nodeName = (node: number) => {
    const known = meshDevices.data?.find((d) => d.node_id === node);
    return known ? deviceTitle(known) : nodeHex(node);
  };
  const dash = formatMessage({ id: "common.format.emDash", defaultMessage: "—" });
  const noTraffic = traffic.isPending ? undefined : dash;
  const noLinks = links.isPending ? undefined : dash;
  const sent = traffic.data?.packets ? traffic.data : null;
  // Hourly stats start at a whole hour, so the figures span from there, not from exactly `range` ago.
  const hours = sent ? Math.max(1, (Date.now() - Date.parse(sent.hourly_start)) / HOUR_MS) : 1;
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
  const furthest = neighbours.reduce<(typeof neighbours)[number] | null>(
    (best, n) => (n.distanceKm != null && (!best || n.distanceKm > best.distanceKm!) ? n : best),
    null,
  );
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
                { rate: formatNumber(sent.packets / hours, { maximumFractionDigits: 1 }) },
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
        value={sent ? `${formatNumber(sent.receptions / sent.packets, { maximumFractionDigits: 1 })}×` : noTraffic}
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
            { id: "page.devices.detail.network.kpi.deliveryHint", defaultMessage: "{got} of {owed} expected per hour" },
            {
              got: formatNumber(delivered, { maximumFractionDigits: 1 }),
              owed: formatNumber(owed, { maximumFractionDigits: 1 }),
            },
          )}
        />
      ) : null}
      <Kpi
        className={kpiPlateClass}
        icon={RiShareLine}
        label={formatMessage({ id: "page.devices.detail.network.kpi.neighbours", defaultMessage: "Neighbours" })}
        value={links.data ? formatNumber(neighbours.length) : noLinks}
        hint={reach.length ? reach.join(" · ") : undefined}
      />
      <Kpi
        className={kpiPlateClass}
        icon={RiSignalTowerLine}
        label={formatMessage({ id: "page.devices.detail.network.kpi.best", defaultMessage: "Best link" })}
        value={
          bestSnr != null
            ? formatMessage(
                { id: "page.devices.detail.links.snrValue", defaultMessage: "{snr} dB" },
                { snr: formatNumber(bestSnr, { maximumFractionDigits: 1 }) },
              )
            : noLinks
        }
        hint={
          strongest && bestSnr != null
            ? formatMessage(
                {
                  id: "page.devices.detail.network.kpi.bestHint",
                  defaultMessage: "{grade, select, good {Good} fair {Fair} other {Weak}}, with {node}",
                },
                { grade: snrGrade(bestSnr), node: nodeName(strongest.node) },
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
            defaultMessage: "Furthest neighbour",
          })}
          value={formatMessage(
            { id: "page.meshes.detail.topology.kpi.km", defaultMessage: "{km} km" },
            { km: formatNumber(furthest.distanceKm!, { maximumFractionDigits: 1 }) },
          )}
          hint={nodeName(furthest.node)}
        />
      ) : null}
    </div>
  );
}
