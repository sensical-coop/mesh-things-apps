import type { MeshTraffic } from "@mtt/contracts";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { ShareDonut } from "@/components/charts/share-donut";
import { PanelFrame } from "@/components/panel-frame";
import { usePortName } from "@/features/mesh-network/use-port-name";

/** Each Meshtastic port's share of all receptions over the range. */
export function PacketTypesPanel({
  traffic,
  receptions,
}: {
  traffic: Array<MeshTraffic>;
  receptions: number;
}): ReactElement {
  const { formatMessage } = useIntl();
  const portName = usePortName();
  const title = formatMessage({ id: "page.meshes.detail.network.types.title", defaultMessage: "Packet types" });

  return (
    <PanelFrame
      title={title}
      description={formatMessage({
        id: "page.meshes.detail.network.types.description",
        defaultMessage: "Share of all receptions, by Meshtastic port.",
      })}
    >
      <ShareDonut
        label={title}
        unit={formatMessage({ id: "page.meshes.detail.network.types.unit", defaultMessage: "receptions" })}
        slices={traffic.map((row) => ({ name: portName(row.name), value: row.receptions }))}
        total={receptions}
      />
    </PanelFrame>
  );
}
