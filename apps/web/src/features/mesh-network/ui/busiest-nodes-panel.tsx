import type { DeviceRead, MeshNodeTraffic } from "@mtt/contracts";
import { RiRouterLine } from "@remixicon/react";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { KpiPanel } from "@/components/kpi/kpi-panel";
import { deviceTitle } from "@/features/device/model";
import { trafficNodeLabel } from "../model";
import { ShareDonut } from "./share-donut";

/** The nodes that sent the most packets, against every packet sent on the mesh. */
export function BusiestNodesPanel({
  nodes,
  packets,
  byUuid,
}: {
  nodes: MeshNodeTraffic[];
  /** Every packet in the range, so the nodes outside the top add up to "other". */
  packets: number;
  byUuid: Map<string, DeviceRead>;
}): ReactElement {
  const { formatMessage } = useIntl();
  const title = formatMessage({ id: "page.meshes.detail.network.nodes.title", defaultMessage: "Busiest nodes" });

  return (
    <KpiPanel
      icon={RiRouterLine}
      label={title}
      hint={formatMessage({
        id: "page.meshes.detail.network.nodes.description",
        defaultMessage: "Share of all packets sent, by node.",
      })}
      className="bg-background-secondary-default"
    >
      {nodes.length ? (
        <ShareDonut
          label={title}
          unit={formatMessage({ id: "page.meshes.detail.network.nodes.unit", defaultMessage: "packets" })}
          slices={nodes.map((row) => ({ name: trafficNodeLabel(row, byUuid, deviceTitle), value: row.packets }))}
          total={packets}
        />
      ) : (
        <p className="text-body-2-regular text-text-tertiary">
          {formatMessage({ id: "page.meshes.detail.network.nodes.none", defaultMessage: "No node sent packets in this range." })}
        </p>
      )}
    </KpiPanel>
  );
}
