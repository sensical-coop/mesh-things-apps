import type { DeviceRead, MeshNodeTraffic } from "@mtt/contracts";
import { DataTable } from "@mtt/ui/components/data-table";
import { RiBroadcastLine, RiRouterLine, RiStackLine } from "@remixicon/react";
import { legacyCreateColumnHelper } from "@tanstack/react-table/legacy";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { ListFrame } from "@/components/list-frame";
import { useDataTableLabels } from "@/hooks/use-data-table-labels";
import { trafficNodeLabel } from "../model";
import { deviceTitle } from "@/features/device/model";
import { TrafficNodeLink } from "./traffic-node-link";

const col = legacyCreateColumnHelper<MeshNodeTraffic>();

/** The nodes that sent the most packets; the API sends the top 20. */
export function BusiestNodesTable({
  nodes,
  byUuid,
}: {
  nodes: MeshNodeTraffic[];
  byUuid: Map<string, DeviceRead>;
}): ReactElement {
  const { formatMessage, formatNumber } = useIntl();
  const tableLabels = useDataTableLabels();
  const columns = [
    col.accessor((row) => trafficNodeLabel(row, byUuid, deviceTitle), {
      id: "node",
      header: formatMessage({ id: "page.meshes.detail.network.nodes.columns.node", defaultMessage: "Node" }),
      meta: { icon: RiRouterLine },
      cell: (info) => <TrafficNodeLink node={info.row.original} byUuid={byUuid} />,
    }),
    col.accessor("packets", {
      header: formatMessage({ id: "page.meshes.detail.network.nodes.columns.packets", defaultMessage: "Packets sent" }),
      meta: { icon: RiStackLine, align: "end" },
      cell: (info) => <span className="tabular-nums">{formatNumber(info.getValue())}</span>,
    }),
    col.accessor("receptions", {
      header: formatMessage({ id: "page.meshes.detail.network.nodes.columns.receptions", defaultMessage: "Receptions" }),
      meta: { icon: RiBroadcastLine, align: "end" },
      cell: (info) => <span className="text-text-secondary tabular-nums">{formatNumber(info.getValue())}</span>,
    }),
  ];

  return (
    <ListFrame
      heading="h3"
      title={formatMessage({ id: "page.meshes.detail.network.nodes.title", defaultMessage: "Busiest nodes" })}
      description={formatMessage({
        id: "page.meshes.detail.network.nodes.description",
        defaultMessage: "The 20 nodes that sent the most packets, and how many times gateways heard them.",
      })}
    >
      <DataTable
        data={nodes}
        columns={columns}
        getRowId={(row) => String(row.node_id)}
        {...tableLabels}
        empty={formatMessage({ id: "page.meshes.detail.network.nodes.none", defaultMessage: "No node sent packets in this range." })}
      />
    </ListFrame>
  );
}
