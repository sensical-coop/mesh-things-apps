import { cx } from "@mtt/ui/utils";
import { useMemo } from "react";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { LoadError } from "@/components/load-error";
import { PanelFrame } from "@/components/panel-frame";
import { SkeletonBlock } from "@/components/skeleton-block";
import { StatsSection } from "@/components/stats-section";
import { StatusCopy } from "@/components/status-copy";
import { devicePosition } from "@/features/device/model";
import { MeshOverviewKpis } from "@/features/mesh-network/ui/mesh-overview-kpis";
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
  onShow,
}: {
  meshId: string;
  meshFailed: boolean;
  devices: ReturnType<typeof useMeshDevicesQuery>;
  hasDevices: boolean;
  attention: MeshAttention | undefined;
  now: number;
  canEdit: boolean;
  onShow: (problem: MeshProblem) => void;
}): ReactElement {
  const { formatMessage } = useIntl();
  const plotted = useMemo(
    () =>
      (devices.data ?? []).flatMap((device) => {
        const position = devicePosition(device);
        return position ? [{ device, lng: position[0], lat: position[1] }] : [];
      }),
    [devices.data],
  );
  const hasMap = plotted.length > 0 || devices.isPending;
  return (
    <>
      {meshFailed ? (
        <StatusCopy>
          {formatMessage({
            id: "page.meshes.detail.error",
            defaultMessage: "This mesh is not in the inventory, or the API is unreachable.",
          })}
        </StatusCopy>
      ) : null}
      <LoadError query={devices}>
        {formatMessage({ id: "page.devices.list.inventory.error", defaultMessage: "Devices didn't load." })}
      </LoadError>
      {devices.data?.length === 0 ? <MeshNoDevices canEdit={canEdit} /> : null}
      {hasDevices ? <MeshAttentionPanel attention={attention} onShow={onShow} /> : null}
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
                    defaultMessage: "Register coordinates on a device to plot the mesh.",
                  })}
                </StatusCopy>
              )}
            </PanelFrame>
          ) : null}
        </div>
      </StatsSection>
      {hasDevices ? (
        <StatsSection
          title={formatMessage({ id: "page.meshes.detail.composition.title", defaultMessage: "Fleet makeup" })}
          description={formatMessage({
            id: "page.meshes.detail.composition.description",
            defaultMessage: "As each device last reported it.",
          })}
        >
          <MeshComposition devices={devices.data} />
        </StatsSection>
      ) : null}
    </>
  );
}
