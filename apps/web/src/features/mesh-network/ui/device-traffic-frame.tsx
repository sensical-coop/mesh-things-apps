import type { DeviceRead } from "@mtt/contracts";
import { useQuery } from "@tanstack/react-query";
import { type ReactElement } from "react";
import { useIntl } from "react-intl";
import { PanelFrame } from "@/components/panel-frame";
import { SeriesPlot } from "@/components/series/series-plot";
import { SkeletonRows } from "@/components/skeleton-rows";
import { StatusCopy } from "@/components/status-copy";
import { readingsRepository } from "@/features/readings/repository";
import { portnumLabel, windowMs } from "../model";
import { ShareDonut } from "./share-donut";

/** What a device transmitted over the last week: packets over time beside their kinds. */
export function DeviceTrafficFrame({ device }: { device: DeviceRead }): ReactElement {
  const { formatMessage } = useIntl();
  const traffic = useQuery(readingsRepository.deviceTraffic(device.uuid, { range: "7d" }));
  const data = traffic.data;

  if (!data || data.packets === 0) {
    return (
      <PanelFrame
        title={formatMessage({ id: "page.devices.detail.traffic.title", defaultMessage: "Traffic" })}
        description={formatMessage({
          id: "page.devices.detail.traffic.loading",
          defaultMessage: "Packets this device sent over the last 7 days.",
        })}
      >
        {traffic.isPending ? <SkeletonRows rows={2} /> : null}
        {traffic.error ? (
          <StatusCopy>
            {formatMessage({
              id: "page.devices.detail.traffic.error",
              defaultMessage: "Traffic did not load. Please check again soon.",
            })}
          </StatusCopy>
        ) : null}
        {data ? (
          <StatusCopy>
            {formatMessage({
              id: "page.devices.detail.traffic.none",
              defaultMessage: "No packets from this device in the last 7 days.",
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
  return (
    <div className="grid gap-3 lg:grid-cols-3">
      <PanelFrame
        className="lg:col-span-2"
        title={chartTitle}
        description={formatMessage(
          {
            id: "page.devices.detail.traffic.description",
            defaultMessage:
              "{packets, plural, one {# packet} other {# packets}} sent over the last 7 days, heard {receptions, plural, one {# time} other {# times}} by the mesh's gateways.",
          },
          { packets: data.packets, receptions: data.receptions },
        )}
      >
        <SeriesPlot points={data.points} seriesLabel={chartTitle} windowMs={windowMs(data.window)} />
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
          slices={data.ports.map((port) => ({ name: portnumLabel(port.name), value: port.packets }))}
          total={data.packets}
        />
      </PanelFrame>
    </div>
  );
}
