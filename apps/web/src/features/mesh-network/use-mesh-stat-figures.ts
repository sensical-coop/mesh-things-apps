import type { MeshStatsResponse } from "@mtt/contracts";
import { RiBroadcastLine, RiNodeTree, RiPulseLine, RiStackLine } from "@remixicon/react";
import { useIntl } from "react-intl";
import { useFormatters } from "@/hooks/use-formatters";

/** The backend's name for the channel-utilization airtime series. */
export const CHANNEL_UTILIZATION = "device_metrics.channel_utilization";

/**
 * The mesh summary's headline figures as `Kpi` props, shared by the overview and the Traffic tab.
 * A `value` is undefined until `summary` is there, so a caller can show its own loading state.
 */
export function useMeshStatFigures(summary: MeshStatsResponse["summary"] | undefined) {
  const { formatMessage, formatNumber } = useIntl();
  const { formatRatio } = useFormatters();
  const dash = formatMessage({ id: "common.format.emDash", defaultMessage: "—" });
  const percent = (value: number | null | undefined) =>
    value == null ? dash : formatNumber(value / 100, { style: "percent", maximumFractionDigits: 1 });

  return {
    dash,
    /** Of the packets that were not rejected, how many could be decoded. */
    decoded:
      summary &&
      (summary.packets > summary.rejected_packets
        ? formatRatio(summary.decoded_packets / (summary.packets - summary.rejected_packets))
        : dash),
    activeNodes: {
      icon: RiNodeTree,
      label: formatMessage({ id: "page.meshes.detail.network.kpi.activeNodes", defaultMessage: "Active nodes" }),
      value: summary && formatNumber(summary.active_nodes),
    },
    packets: {
      icon: RiStackLine,
      label: formatMessage({ id: "page.meshes.detail.network.kpi.packets", defaultMessage: "Packets" }),
      value: summary && formatNumber(summary.packets),
    },
    utilization: {
      icon: RiPulseLine,
      label: formatMessage({
        id: "page.meshes.detail.network.kpi.utilization",
        defaultMessage: "Channel utilization",
      }),
      value: summary && percent(summary.channel_utilization_mean),
      hint:
        summary &&
        (summary.channel_utilization_peak == null
          ? formatMessage({
              id: "page.meshes.detail.network.kpi.utilizationNone",
              defaultMessage: "No node reports device metrics",
            })
          : formatMessage(
              { id: "page.meshes.detail.network.kpi.utilizationPeak", defaultMessage: "Peak {value}" },
              { value: percent(summary.channel_utilization_peak) },
            )),
    },
    perPacket: {
      icon: RiBroadcastLine,
      label: formatMessage({
        id: "page.meshes.detail.network.kpi.perPacket",
        defaultMessage: "Receptions per packet",
      }),
      value:
        summary &&
        (summary.receptions_per_packet == null
          ? dash
          : formatNumber(summary.receptions_per_packet, { maximumFractionDigits: 2 })),
    },
  };
}
