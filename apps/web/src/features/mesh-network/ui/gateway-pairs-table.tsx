import type { DeviceRead, MeshGatewayPair } from "@mtt/contracts";
import { DataTable } from "@mtt/ui/components/data-table";
import { RiPercentLine, RiRouterLine, RiSignalTowerLine, RiStackLine } from "@remixicon/react";
import { legacyCreateColumnHelper } from "@tanstack/react-table/legacy";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { useDataTableLabels } from "@/hooks/use-data-table-labels";
import { useFormatters } from "@/hooks/use-formatters";
import { trafficNodeLabel } from "../model";
import { TrafficNodeLink } from "./traffic-node-link";

const col = legacyCreateColumnHelper<MeshGatewayPair>();

/** Gateways that heard the same packets: how many, what part of each one's receptions, and who heard them stronger. */
export function GatewayPairsTable({
  pairs,
  receptions,
  byUuid,
}: {
  pairs: Array<MeshGatewayPair>;
  /** Each gateway's receptions over the range, by node number. */
  receptions: Map<number, number>;
  byUuid: Map<string, DeviceRead>;
}): ReactElement {
  const { formatMessage, formatNumber } = useIntl();
  const { formatRatio } = useFormatters();
  const tableLabels = useDataTableLabels();
  const dash = formatMessage({ id: "common.format.emDash", defaultMessage: "—" });
  const shareOf = (row: MeshGatewayPair, gateway: number) => {
    const total = receptions.get(gateway);
    return total ? row.common_packets / total : null;
  };
  const percent = (value: number | null) => (
    <span className="text-text-secondary tabular-nums">{formatRatio(value)}</span>
  );
  const signed = (value: number | null, digits: number) => (
    <span className="text-text-secondary tabular-nums">
      {value == null
        ? dash
        : formatNumber(value, {
            minimumFractionDigits: digits,
            maximumFractionDigits: digits,
            signDisplay: "exceptZero",
          })}
    </span>
  );
  const columns = [
    col.accessor((row) => trafficNodeLabel({ node_id: row.gateway_a, device_uuid: row.device_uuid_a }, byUuid), {
      id: "gateway_a",
      header: formatMessage({ id: "page.meshes.detail.network.overlap.columns.a", defaultMessage: "Gateway A" }),
      size: 180,
      meta: { icon: RiRouterLine },
      cell: ({ row }) => (
        <TrafficNodeLink
          node={{ node_id: row.original.gateway_a, device_uuid: row.original.device_uuid_a }}
          byUuid={byUuid}
        />
      ),
    }),
    col.accessor((row) => trafficNodeLabel({ node_id: row.gateway_b, device_uuid: row.device_uuid_b }, byUuid), {
      id: "gateway_b",
      header: formatMessage({ id: "page.meshes.detail.network.overlap.columns.b", defaultMessage: "Gateway B" }),
      size: 180,
      meta: { icon: RiRouterLine },
      cell: ({ row }) => (
        <TrafficNodeLink
          node={{ node_id: row.original.gateway_b, device_uuid: row.original.device_uuid_b }}
          byUuid={byUuid}
        />
      ),
    }),
    col.accessor("common_packets", {
      header: formatMessage({ id: "page.meshes.detail.network.overlap.columns.common", defaultMessage: "Both heard" }),
      size: 170,
      meta: { icon: RiStackLine, align: "end" },
      cell: (info) => <span className="tabular-nums">{formatNumber(info.getValue())}</span>,
    }),
    col.accessor((row) => shareOf(row, row.gateway_a), {
      id: "share_a",
      header: formatMessage({ id: "page.meshes.detail.network.overlap.columns.shareA", defaultMessage: "Of A's" }),
      meta: { icon: RiPercentLine, align: "end" },
      cell: (info) => percent(info.getValue()),
    }),
    col.accessor((row) => shareOf(row, row.gateway_b), {
      id: "share_b",
      header: formatMessage({ id: "page.meshes.detail.network.overlap.columns.shareB", defaultMessage: "Of B's" }),
      meta: { icon: RiPercentLine, align: "end" },
      cell: (info) => percent(info.getValue()),
    }),
    col.accessor("snr_diff_mean", {
      header: formatMessage({ id: "page.meshes.detail.network.overlap.columns.snr", defaultMessage: "SNR A − B (dB)" }),
      size: 170,
      meta: { icon: RiSignalTowerLine, align: "end" },
      cell: (info) => signed(info.getValue(), 1),
    }),
    col.accessor("rssi_diff_mean", {
      header: formatMessage({
        id: "page.meshes.detail.network.overlap.columns.rssi",
        defaultMessage: "RSSI A − B (dBm)",
      }),
      size: 170,
      meta: { icon: RiSignalTowerLine, align: "end" },
      cell: (info) => signed(info.getValue(), 0),
    }),
  ];

  return (
    <DataTable
      id="gateway-pairs"
      data={pairs}
      columns={columns}
      getRowId={(row) => `${row.gateway_a}-${row.gateway_b}`}
      {...tableLabels}
      empty={formatMessage({
        id: "page.meshes.detail.network.overlap.none",
        defaultMessage: "No packet was heard by more than one gateway in this range.",
      })}
    />
  );
}
