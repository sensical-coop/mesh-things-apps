import type { MeshTraffic } from "@mtt/contracts";
import { DataTable } from "@mtt/ui/components/data-table";
import { RiBroadcastLine, RiPercentLine, RiPriceTag3Line, RiStackLine } from "@remixicon/react";
import { legacyCreateColumnHelper } from "@tanstack/react-table/legacy";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { ListFrame } from "@/components/list-frame";
import { useDataTableLabels } from "@/hooks/use-data-table-labels";
import { portnumLabel } from "../model";

const col = legacyCreateColumnHelper<MeshTraffic>();

/** Packets and receptions per Meshtastic port, over the whole range. */
export function PacketTypesTable({ traffic, receptions }: { traffic: MeshTraffic[]; receptions: number }): ReactElement {
  const { formatMessage, formatNumber } = useIntl();
  const tableLabels = useDataTableLabels();
  const figure = (value: number) => <span className="tabular-nums">{formatNumber(value)}</span>;
  const columns = [
    col.accessor((row) => portnumLabel(row.name), {
      id: "type",
      header: formatMessage({ id: "page.meshes.detail.network.types.columns.type", defaultMessage: "Type" }),
      meta: { icon: RiPriceTag3Line },
    }),
    col.accessor("packets", {
      header: formatMessage({ id: "page.meshes.detail.network.types.columns.packets", defaultMessage: "Packets" }),
      meta: { icon: RiStackLine, align: "end" },
      cell: (info) => figure(info.getValue()),
    }),
    col.accessor("receptions", {
      header: formatMessage({ id: "page.meshes.detail.network.types.columns.receptions", defaultMessage: "Receptions" }),
      meta: { icon: RiBroadcastLine, align: "end" },
      cell: (info) => figure(info.getValue()),
    }),
    col.accessor((row) => (receptions ? row.receptions / receptions : 0), {
      id: "share",
      header: formatMessage({ id: "page.meshes.detail.network.types.columns.share", defaultMessage: "Share" }),
      meta: { icon: RiPercentLine, align: "end" },
      cell: (info) => (
        <span className="text-text-secondary tabular-nums">
          {formatNumber(info.getValue(), { style: "percent", maximumFractionDigits: 1 })}
        </span>
      ),
    }),
  ];

  return (
    <ListFrame
      heading="h3"
      title={formatMessage({ id: "page.meshes.detail.network.types.title", defaultMessage: "Packet types" })}
      description={formatMessage({
        id: "page.meshes.detail.network.types.description",
        defaultMessage: "Packets by Meshtastic port, and their share of all receptions.",
      })}
    >
      <DataTable data={traffic} columns={columns} getRowId={(row) => row.name} {...tableLabels} />
    </ListFrame>
  );
}
