import type { DeviceRead } from "@mtt/contracts";
import { useMemo } from "react";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { KpiSkeleton } from "@/components/kpi/kpi-skeleton";
import { StatusCopy } from "@/components/status-copy";
import { parseWindowMs } from "@/lib/time";
import { newDevices } from "../model";
import { useMeshStatsQuery } from "../queries";
import { NetworkFigures } from "./network-figures";
import { StatsRangeBar, useStatsRange } from "./stats-range-bar";

/** A mesh's traffic: totals, charts and how packets and gateways break down. */
export function MeshTrafficTab({ meshId, devices }: { meshId: string; devices: Array<DeviceRead> }): ReactElement {
  const { formatMessage, formatNumber } = useIntl();
  const [range] = useStatsRange();
  // react-query pauses the interval while the tab is hidden; the tab unmounts this when it is not selected.
  const stats = useMeshStatsQuery(meshId, range);
  const byUuid = useMemo(() => new Map(devices.map((device) => [device.uuid, device])), [devices]);

  return (
    <div className="flex flex-col gap-8">
      <StatsRangeBar
        description={formatMessage({
          id: "page.meshes.detail.network.scope",
          defaultMessage:
            "Packets heard by this mesh's gateways, including text, routing and packets that could not be decrypted.",
        })}
        updatedAt={stats.data?.generated_at}
      />
      {stats.isPending ? <KpiSkeleton className="@md/page:grid-cols-2 @min-[57rem]/page:grid-cols-4" /> : null}
      {stats.error ? (
        <StatusCopy>
          {formatMessage({
            id: "page.meshes.detail.network.error",
            defaultMessage: "Network figures didn't load. Try again in a moment.",
          })}
        </StatusCopy>
      ) : null}
      {stats.data ? (
        <div
          className="flex flex-col gap-8 transition-opacity aria-busy:opacity-60"
          aria-busy={stats.isPlaceholderData}
        >
          <NetworkFigures
            stats={stats.data}
            byUuid={byUuid}
            newNodes={newDevices(devices, parseWindowMs(range)!, Date.parse(stats.data.generated_at))}
            formatNumber={formatNumber}
          />
        </div>
      ) : null}
    </div>
  );
}
