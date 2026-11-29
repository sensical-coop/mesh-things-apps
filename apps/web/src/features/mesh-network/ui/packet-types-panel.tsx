import type { MeshTraffic } from "@mtt/contracts";
import { RiPriceTag3Line } from "@remixicon/react";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { KpiPanel } from "@/components/kpi/kpi-panel";
import { portnumLabel } from "../model";
import { RankedBars } from "./ranked-bars";

/** Each Meshtastic port's share of all receptions over the range, largest first. */
export function PacketTypesPanel({ traffic, receptions }: { traffic: MeshTraffic[]; receptions: number }): ReactElement {
  const { formatMessage, formatNumber } = useIntl();
  const title = formatMessage({ id: "page.meshes.detail.network.types.title", defaultMessage: "Packet types" });
  const rows = [...traffic]
    .sort((a, b) => b.receptions - a.receptions)
    .map((row) => ({
      key: row.name,
      label: portnumLabel(row.name),
      value: row.receptions,
      display: formatNumber(receptions ? row.receptions / receptions : 0, { style: "percent", maximumFractionDigits: 1 }),
    }));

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
      <RankedBars rows={rows} label={title} />
    </KpiPanel>
  );
}
