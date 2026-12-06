import type { DeviceRead } from "@mtt/contracts";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { useMeshStatsQuery } from "../queries";
import { StatsRangeBar, useStatsRange } from "./stats-range-bar";
import { TopologySection } from "./topology-section";

/** Who hears whom on a mesh: topology figures, the links map or graph, traceroutes and relays. */
export function MeshTopologyTab({ meshId, devices }: { meshId: string; devices: Array<DeviceRead> }): ReactElement {
  const { formatMessage } = useIntl();
  const [range] = useStatsRange();
  // The same query as the Traffic tab, so switching tabs reuses its cached figures for the relays.
  const stats = useMeshStatsQuery(meshId, range);
  return (
    <div className="flex flex-col gap-6">
      <StatsRangeBar
        description={formatMessage({
          id: "page.meshes.detail.topology.scope",
          defaultMessage: "Links and relays heard in the selected range; traceroutes from the last 30 days.",
        })}
      />
      <TopologySection meshId={meshId} range={range} devices={devices} relays={stats.data?.relays ?? []} />
    </div>
  );
}
