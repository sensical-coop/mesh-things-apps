import type { DeviceRead } from "@mtt/contracts";
import { RiRulerLine, RiShareLine, RiSignalTowerLine, RiStackLine } from "@remixicon/react";
import { useQuery } from "@tanstack/react-query";
import { type ReactElement, useMemo } from "react";
import { useIntl } from "react-intl";
import { Kpi } from "@/components/kpi/kpi";
import { deviceTitle } from "@/features/device/model";
import { useMeshDevicesQuery } from "@/features/mesh/queries";
import { meshRepository } from "@/features/mesh/repository";
import { readingsRepository } from "@/features/readings/repository";
import { deviceNeighbours, nodeHex } from "../model";

const PANEL = "bg-background-secondary-default";

/** A device's last week on the radio at a glance: what it sent, who it talks to, its best and furthest link. */
export function DeviceNetworkKpis({ device }: { device: DeviceRead }): ReactElement {
  const { formatMessage, formatNumber } = useIntl();
  // Same queries as the frames below, so React Query serves them once.
  const traffic = useQuery(readingsRepository.deviceTraffic(device.uuid, { range: "7d" }));
  const links = useQuery(meshRepository.links(device.mesh_id, { since: "7d", node_id: String(device.node_id) }));
  const meshDevices = useMeshDevicesQuery(device.mesh_id);
  const neighbours = useMemo(() => deviceNeighbours(links.data ?? [], device.node_id), [links.data, device.node_id]);
  const nodeName = (node: number) => {
    const known = meshDevices.data?.find((d) => d.node_id === node);
    return known ? deviceTitle(known) : nodeHex(node);
  };
  const dash = formatMessage({ id: "common.format.emDash", defaultMessage: "—" });
  const strongest = neighbours[0];
  const bestSnr = strongest ? Math.max(strongest.hears ?? -Infinity, strongest.heardBy ?? -Infinity) : null;
  const furthest = neighbours.reduce<(typeof neighbours)[number] | null>(
    (best, n) => (n.distanceKm != null && (!best || n.distanceKm > best.distanceKm!) ? n : best),
    null,
  );

  return (
    <div className="oa-arrive grid gap-3 sm:grid-cols-2 lg:grid-cols-4" role="group">
      <Kpi
        className={PANEL}
        icon={RiStackLine}
        label={formatMessage({ id: "page.devices.detail.network.kpi.packets", defaultMessage: "Packets sent" })}
        value={traffic.data ? formatNumber(traffic.data.packets) : dash}
        hint={
          traffic.data
            ? formatMessage(
                {
                  id: "page.devices.detail.network.kpi.packetsHint",
                  defaultMessage: "{receptions} receptions in 7 days",
                },
                { receptions: formatNumber(traffic.data.receptions) },
              )
            : undefined
        }
      />
      <Kpi
        className={PANEL}
        icon={RiShareLine}
        label={formatMessage({ id: "page.devices.detail.network.kpi.neighbours", defaultMessage: "Neighbours" })}
        value={links.data ? formatNumber(neighbours.length) : dash}
        hint={
          neighbours.length
            ? formatMessage(
                {
                  id: "page.devices.detail.network.kpi.neighboursHint",
                  defaultMessage: "Heard {hears} · heard by {heardBy}",
                },
                {
                  hears: neighbours.filter((n) => n.hears != null).length,
                  heardBy: neighbours.filter((n) => n.heardBy != null).length,
                },
              )
            : undefined
        }
      />
      <Kpi
        className={PANEL}
        icon={RiSignalTowerLine}
        label={formatMessage({ id: "page.devices.detail.network.kpi.best", defaultMessage: "Best link" })}
        value={
          bestSnr != null
            ? formatMessage(
                { id: "page.devices.detail.links.snrValue", defaultMessage: "{snr} dB" },
                { snr: formatNumber(bestSnr, { maximumFractionDigits: 1 }) },
              )
            : dash
        }
        hint={strongest ? nodeName(strongest.node) : undefined}
      />
      <Kpi
        className={PANEL}
        icon={RiRulerLine}
        label={formatMessage({ id: "page.devices.detail.network.kpi.furthest", defaultMessage: "Furthest neighbour" })}
        value={
          furthest
            ? formatMessage(
                { id: "page.meshes.detail.topology.kpi.km", defaultMessage: "{km} km" },
                { km: formatNumber(furthest.distanceKm!, { maximumFractionDigits: 1 }) },
              )
            : dash
        }
        hint={furthest ? nodeName(furthest.node) : undefined}
      />
    </div>
  );
}
