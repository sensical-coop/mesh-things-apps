import type { DeviceRead } from "@mtt/contracts";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { TOP_SERIES } from "@/components/charts/series-colors";
import { ShareDonut } from "@/components/charts/share-donut";
import { PanelFrame } from "@/components/panel-frame";
import { SkeletonRows } from "@/components/skeleton-rows";
import { StatusCopy } from "@/components/status-copy";
import { stackedPackets, statsTimeRange } from "../model";
import { useDeviceTrafficQuery } from "../queries";
import { usePortName } from "../use-port-name";
import { useStatsRange } from "../use-stats-range";
import { TrafficPlot } from "./traffic-plot";

export function DeviceTrafficFrame({ device }: { device: DeviceRead }): ReactElement {
  const { formatMessage } = useIntl();
  const portName = usePortName();
  const [range] = useStatsRange();
  const traffic = useDeviceTrafficQuery(device, range);
  const data = traffic.data;

  if (!data || data.packets === 0) {
    return (
      <PanelFrame
        title={formatMessage({ id: "page.devices.detail.traffic.title", defaultMessage: "Traffic" })}
        description={formatMessage({
          id: "page.devices.detail.traffic.loading",
          defaultMessage: "Packets this device sent in this range.",
        })}
      >
        {traffic.isPending ? <SkeletonRows rows={2} /> : null}
        {traffic.error ? (
          <StatusCopy>
            {formatMessage({
              id: "page.devices.detail.traffic.error",
              defaultMessage: "Traffic didn't load. Try again in a moment.",
            })}
          </StatusCopy>
        ) : null}
        {data ? (
          <StatusCopy>
            {formatMessage({
              id: "page.devices.detail.traffic.none",
              defaultMessage: "No packets from this device in this range.",
            })}
          </StatusCopy>
        ) : null}
      </PanelFrame>
    );
  }

  const chartTitle = formatMessage(
    { id: "page.devices.detail.traffic.chart", defaultMessage: "Packets per {window}" },
    { window: data.window },
  );
  const typesTitle = formatMessage({ id: "page.devices.detail.traffic.types", defaultMessage: "Packet types" });
  // Packets are kept by the hour: a one-hour range is a single bucket, nothing to draw a line through.
  const stacked = stackedPackets(data, TOP_SERIES);
  const drawn = stacked.rows.length > 1;
  const description = [
    formatMessage(
      {
        id: "page.devices.detail.traffic.description",
        defaultMessage:
          "{packets, plural, one {# packet} other {# packets}} sent, heard {receptions, plural, one {# time} other {# times}} by the mesh's gateways.",
      },
      { packets: data.packets, receptions: data.receptions },
    ),
    drawn
      ? formatMessage(
          {
            id: "page.devices.detail.traffic.partial",
            defaultMessage: "The dashed end is the {window} still being counted.",
          },
          { window: data.window },
        )
      : null,
  ]
    .filter(Boolean)
    .join(" ");
  return (
    <div
      className="grid gap-3 transition-opacity aria-busy:opacity-60 @4xl/page:grid-cols-3"
      aria-busy={traffic.isPlaceholderData}
    >
      <PanelFrame className="@4xl/page:col-span-2" title={chartTitle} description={description}>
        {drawn ? (
          <TrafficPlot {...stacked} timeRange={statsTimeRange(data)} label={chartTitle} partialLast />
        ) : (
          <StatusCopy>
            {data.range === "1h"
              ? formatMessage({
                  id: "page.devices.detail.traffic.single",
                  defaultMessage:
                    "Packets are counted by the hour, so this range is a single bucket. Pick 24 hours or more to see a trend.",
                })
              : formatMessage({
                  id: "page.meshes.detail.network.trafficChart.few",
                  defaultMessage: "Too few points in this range to draw a chart.",
                })}
          </StatusCopy>
        )}
      </PanelFrame>
      <PanelFrame
        title={typesTitle}
        description={formatMessage({
          id: "page.devices.detail.traffic.typesHint",
          defaultMessage: "Share of the packets it sent, by Meshtastic port.",
        })}
      >
        <ShareDonut
          label={typesTitle}
          unit={formatMessage({ id: "page.meshes.detail.network.nodes.unit", defaultMessage: "packets" })}
          slices={data.ports.map((port) => ({ name: portName(port.name), value: port.packets }))}
          total={data.packets}
        />
      </PanelFrame>
    </div>
  );
}
