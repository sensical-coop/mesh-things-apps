import type { DeviceRead, MeshNodeTraffic } from "@mtt/contracts";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { PanelFrame } from "@/components/panel-frame";
import { useFormatters } from "@/hooks/use-formatters";
import { trafficNodeLabel } from "../model";
import { RankedBars } from "./ranked-bars";

const BUSIEST_NODES = 10;

export function BusiestNodesPanel({
  nodes,
  packets,
  byUuid,
}: {
  nodes: Array<MeshNodeTraffic>;
  /** Every packet in the range, to tell how much of it the nodes shown sent. */
  packets: number;
  byUuid: Map<string, DeviceRead>;
}): ReactElement {
  const { formatMessage, formatNumber } = useIntl();
  const { formatRatio } = useFormatters();
  const title = formatMessage({ id: "page.meshes.detail.network.nodes.title", defaultMessage: "Busiest nodes" });
  const rows = [...nodes]
    .sort((a, b) => b.packets - a.packets)
    .slice(0, BUSIEST_NODES)
    .map((row) => ({ key: String(row.node_id), label: trafficNodeLabel(row, byUuid), value: row.packets }));
  const shown = rows.reduce((sum, row) => sum + row.value, 0);

  return (
    <PanelFrame
      title={title}
      description={
        rows.length
          ? formatMessage(
              {
                id: "page.meshes.detail.network.nodes.description",
                defaultMessage: "Packets sent, by node. These add up to {share} of the mesh's packets.",
              },
              { share: formatRatio(shown / packets) },
            )
          : undefined
      }
    >
      {rows.length ? (
        <RankedBars
          label={title}
          measure={formatMessage({ id: "page.meshes.detail.network.nodes.unit", defaultMessage: "packets" })}
          rows={rows}
          describe={(value) => `${formatNumber(value)} (${formatRatio(value / packets)})`}
        />
      ) : (
        <p className="text-body-2-regular text-text-tertiary">
          {formatMessage({
            id: "page.meshes.detail.network.nodes.none",
            defaultMessage: "No node sent packets in this range.",
          })}
        </p>
      )}
    </PanelFrame>
  );
}
