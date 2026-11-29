import type { DeviceRead, MeshNodeTraffic } from "@mtt/contracts";
import { RiRouterLine } from "@remixicon/react";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { KpiPanel } from "@/components/kpi/kpi-panel";
import { deviceTitle } from "@/features/device/model";
import { trafficNodeLabel } from "../model";
import { RankedBarChart } from "./ranked-bar-chart";

// The API sends the top 20; ten keep the panel as tall as the packet types beside it.
const TOP = 10;

/** The nodes that sent the most packets, by device name when registered. */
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
        <RankedBarChart
          label={title}
          valueLabel={formatMessage({ id: "page.meshes.detail.network.nodes.packets", defaultMessage: "Packets sent" })}
          rows={nodes.slice(0, TOP).map((row) => ({
            name: trafficNodeLabel(row, byUuid, deviceTitle),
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
