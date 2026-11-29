import type { MeshTraffic } from "@mtt/contracts";
import { RiPriceTag3Line } from "@remixicon/react";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { KpiPanel } from "@/components/kpi/kpi-panel";
import { portnumLabel } from "../model";
import { ShareDonut } from "./share-donut";

/** Each Meshtastic port's share of all receptions over the range. */
export function PacketTypesPanel({ traffic, receptions }: { traffic: MeshTraffic[]; receptions: number }): ReactElement {
  const { formatMessage } = useIntl();
  const title = formatMessage({ id: "page.meshes.detail.network.types.title", defaultMessage: "Packet types" });

  return (
    <KpiPanel
      icon={RiPriceTag3Line}
      label={title}
      hint={formatMessage({
        id: "page.meshes.detail.network.types.description",
        defaultMessage: "Share of all receptions, by Meshtastic port.",
      })}
      className="bg-background-secondary-default"
    >
      <ShareDonut
        label={title}
        unit={formatMessage({ id: "page.meshes.detail.network.types.unit", defaultMessage: "receptions" })}
        slices={traffic.map((row) => ({ name: portnumLabel(row.name), value: row.receptions }))}
        total={receptions}
      />
    </KpiPanel>
  );
}
