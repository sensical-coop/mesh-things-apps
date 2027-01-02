import { cx } from "@mtt/ui/utils";
import { useMemo } from "react";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { LoadError } from "@/components/load-error";
import { PanelFrame } from "@/components/panel-frame";
import { SkeletonBlock } from "@/components/skeleton-block";
import { StatsSection } from "@/components/stats-section";
import { StatusCopy } from "@/components/status-copy";
import { MeshOverviewKpis } from "@/features/mesh-network/ui/mesh-overview-kpis";
import { devicePoints } from "@/features/mesh/model";
import type { MeshAttention, MeshProblem } from "@/features/mesh/model";
import type { useMeshDevicesQuery } from "@/features/mesh/queries";
import { MeshAttentionPanel } from "@/features/mesh/ui/mesh-attention-panel";
import { MeshComposition } from "@/features/mesh/ui/mesh-composition";
import { MeshFleetMap } from "./mesh-fleet-map";
import { MeshNoDevices } from "./mesh-no-devices";

export function MeshOverviewTab({
  meshId,
  meshFailed,
  devices,
  hasDevices,
  attention,
  now,
  canEdit,
  onConnect,
  onShow,
}: {
  meshId: string;
  meshFailed: boolean;
  devices: ReturnType<typeof useMeshDevicesQuery>;
  hasDevices: boolean;
  attention: MeshAttention | undefined;
  now: number;
  canEdit: boolean;
  onConnect: (() => void) | undefined;
  onShow: (problem: MeshProblem) => void;
}): ReactElement {
  const { formatMessage } = useIntl();
  const plotted = useMemo(() => devicePoints(devices.data ?? []), [devices.data]);
  const hasMap = plotted.length > 0 || devices.isPending;
  return (
    <>
      {meshFailed ? (
        <StatusCopy>
          {formatMessage({
            id: "page.meshes.detail.error",
            defaultMessage: "We couldn't load this mesh. Try again in a moment.",
          })}
        </StatusCopy>
      ) : null}
      <LoadError query={devices}>
        {formatMessage({ id: "page.devices.list.inventory.error", defaultMessage: "We couldn't load your devices." })}
      </LoadError>
      {devices.data?.length === 0 ? <MeshNoDevices canEdit={canEdit} onConnect={onConnect} /> : null}
      {hasDevices && canEdit ? <MeshAttentionPanel attention={attention} onShow={onShow} /> : null}
      <StatsSection
        title={formatMessage({ id: "page.meshes.detail.overview.last24h", defaultMessage: "Last 24 hours" })}
      >
        <div className={cx("grid gap-8", hasMap && "@5xl/page:grid-cols-4 @5xl/page:gap-3")}>
          <MeshOverviewKpis meshId={meshId} devices={devices.data} now={now} column={hasMap} />
          {hasDevices ? (
            <PanelFrame flush={hasMap} className={hasMap ? "@5xl/page:col-span-3" : undefined}>
              {plotted.length ? (
                <MeshFleetMap points={plotted} now={now} />
              ) : devices.isPending ? (
                <SkeletonBlock className="h-112 grow" />
              ) : (
                <StatusCopy>
                  {formatMessage({
                    id: "page.meshes.detail.fleet.noneToPlot",
                    defaultMessage: "Add coordinates to a device to show it on the map.",
                  })}
                </StatusCopy>
              )}
            </PanelFrame>
          ) : null}
        </div>
      </StatsSection>
      {hasDevices ? (
        <StatsSection
          title={formatMessage({ id: "page.meshes.detail.composition.title", defaultMessage: "Hardware and firmware" })}
        >
          <MeshComposition devices={devices.data} />
        </StatsSection>
      ) : null}
    </>
  );
}
