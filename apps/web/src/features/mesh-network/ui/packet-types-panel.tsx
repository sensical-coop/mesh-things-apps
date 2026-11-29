import type { MeshTraffic } from "@mtt/contracts";
import { RiPriceTag3Line } from "@remixicon/react";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { KpiPanel } from "@/components/kpi/kpi-panel";
import { portnumLabel } from "../model";
import { RankedBarChart } from "./ranked-bar-chart";

/** Each Meshtastic port's share of all receptions over the range, largest first. */
export function PacketTypesPanel({ traffic, receptions }: { traffic: MeshTraffic[]; receptions: number }): ReactElement {
  const { formatMessage, formatNumber } = useIntl();
  const title = formatMessage({ id: "page.meshes.detail.network.types.title", defaultMessage: "Packet types" });
  const rows = [...traffic]
    .sort((a, b) => b.receptions - a.receptions)
    .map((row) => {
      const share = receptions ? row.receptions / receptions : 0;
      return {
        name: portnumLabel(row.name),
        // Percent with one decimal: the chart prints the raw number.
        value: Math.round(share * 1000) / 10,
        display: formatNumber(share, { style: "percent", maximumFractionDigits: 1 }),
      };
    });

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
      <RankedBarChart
        label={title}
        valueLabel={formatMessage({ id: "page.meshes.detail.network.types.share", defaultMessage: "Share (%)" })}
        rows={rows}
      />
    </KpiPanel>
  );
}
