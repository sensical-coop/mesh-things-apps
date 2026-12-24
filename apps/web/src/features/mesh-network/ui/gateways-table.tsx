import type { DeviceRead, MeshGatewayTraffic } from "@mtt/contracts";
import { DataTable } from "@mtt/ui/components/data-table";
import {
  RiBroadcastLine,
  RiPercentLine,
  RiRouterLine,
  RiSignalTowerLine,
  RiArrowRightDownLine,
} from "@remixicon/react";
import { legacyCreateColumnHelper } from "@tanstack/react-table/legacy";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { useDataTableLabels } from "@/hooks/use-data-table-labels";
import { trafficNodeLabel } from "../model";
import { TrafficNodeLink } from "./traffic-node-link";

const col = legacyCreateColumnHelper<MeshGatewayTraffic>();

/** Each gateway's receptions, its share of the mesh's, and the signal it hears. */
export function GatewaysTable({
  gateways,
  byUuid,
}: {
  gateways: Array<MeshGatewayTraffic>;
  byUuid: Map<string, DeviceRead>;
}): ReactElement {
  const { formatMessage, formatNumber } = useIntl();
  const tableLabels = useDataTableLabels();
  const dash = formatMessage({ id: "common.format.emDash", defaultMessage: "—" });
  const figure = (value: number | null, digits = 0) => (
    <span className="text-text-secondary tabular-nums">
      {value == null
        ? dash
        : formatNumber(value, {
            minimumFractionDigits: digits,
            maximumFractionDigits: digits,
            signDisplay: "negative",
          })}
    </span>
  );
  const columns = [
    col.accessor((row) => trafficNodeLabel(row, byUuid), {
      id: "gateway",
      header: formatMessage({ id: "page.meshes.detail.network.gateways.columns.gateway", defaultMessage: "Gateway" }),
      size: 180,
      meta: { icon: RiRouterLine },
      cell: (info) => <TrafficNodeLink node={info.row.original} byUuid={byUuid} />,
    }),
    col.accessor("receptions", {
      header: formatMessage({
        id: "page.meshes.detail.network.gateways.columns.receptions",
        defaultMessage: "Receptions",
      }),
      meta: { icon: RiBroadcastLine, align: "end" },
      cell: (info) => <span className="tabular-nums">{formatNumber(info.getValue())}</span>,
    }),
    col.accessor("share", {
      header: formatMessage({ id: "page.meshes.detail.network.gateways.columns.share", defaultMessage: "Share" }),
      meta: { icon: RiPercentLine, align: "end" },
      cell: (info) => (
        <span className="text-text-secondary tabular-nums">
          {formatNumber(info.getValue(), {
            style: "percent",
            minimumFractionDigits: 1,
            maximumFractionDigits: 1,
          })}
        </span>
      ),
    }),
    col.accessor("direct_receptions", {
      header: formatMessage({ id: "page.meshes.detail.network.gateways.columns.direct", defaultMessage: "Direct" }),
      meta: { icon: RiArrowRightDownLine, align: "end" },
      cell: (info) => figure(info.getValue()),
    }),
    col.accessor("rx_snr_mean", {
      header: formatMessage({ id: "page.meshes.detail.network.gateways.columns.snr", defaultMessage: "SNR (dB)" }),
      meta: { icon: RiSignalTowerLine, align: "end" },
      cell: (info) => figure(info.getValue(), 1),
    }),
    col.accessor("rx_rssi_mean", {
      header: formatMessage({ id: "page.meshes.detail.network.gateways.columns.rssi", defaultMessage: "RSSI (dBm)" }),
      meta: { icon: RiSignalTowerLine, align: "end" },
      cell: (info) => figure(info.getValue()),
    }),
  ];

  return (
    <DataTable
      id="gateways"
      data={gateways}
      columns={columns}
      getRowId={(row) => String(row.node_id)}
      {...tableLabels}
      empty={formatMessage({
        id: "page.meshes.detail.network.gateways.none",
        defaultMessage: "No gateway heard packets in this range.",
      })}
    />
  );
}
