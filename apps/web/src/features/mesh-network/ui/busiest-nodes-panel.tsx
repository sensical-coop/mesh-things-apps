import type { DeviceRead, MeshNodeTraffic } from "@mtt/contracts";
import { RiRouterLine } from "@remixicon/react";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { KpiPanel } from "@/components/kpi/kpi-panel";
import { RankedBars } from "./ranked-bars";
import { TrafficNodeLink } from "./traffic-node-link";

// The API sends the top 20; ten keep the panel as tall as the packet types beside it.
const TOP = 10;

/** The nodes that sent the most packets, linked to their device when registered. */
export function BusiestNodesPanel({
  nodes,
  byUuid,
}: {
  nodes: MeshNodeTraffic[];
  byUuid: Map<string, DeviceRead>;
}): ReactElement {
  const { formatMessage, formatNumber } = useIntl();
  const title = formatMessage({ id: "page.meshes.detail.network.nodes.title", defaultMessage: "Busiest nodes" });

  return (
    <KpiPanel
      icon={RiRouterLine}
      label={title}
      hint={formatMessage(
        { id: "page.meshes.detail.network.nodes.description", defaultMessage: "The {count} nodes that sent the most packets." },
        { count: TOP },
      )}
      className="bg-background-secondary-default"
    >
      {nodes.length ? (
        <RankedBars
          label={title}
          rows={nodes.slice(0, TOP).map((row) => ({
            key: String(row.node_id),
            label: <TrafficNodeLink node={row} byUuid={byUuid} />,
            value: row.packets,
            display: formatNumber(row.packets),
          }))}
        />
      ) : (
        <p className="text-body-2-regular text-text-tertiary">
          {formatMessage({ id: "page.meshes.detail.network.nodes.none", defaultMessage: "No node sent packets in this range." })}
        </p>
      )}
    </KpiPanel>
  );
}
