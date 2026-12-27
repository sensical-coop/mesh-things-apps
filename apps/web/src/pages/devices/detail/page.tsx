import { formatNodeId } from "@mtt/domain/device/NodeId";
import { RiDashboardLine, RiFlowChart, RiSignalTowerLine } from "@remixicon/react";
import { Link, notFound, useParams } from "@tanstack/react-router";
import { parseAsStringLiteral, useQueryState } from "nuqs";
import { useState } from "react";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { DetailHeader } from "@/components/detail-header";
import { DetailItem } from "@/components/detail-item";
import { DialogPresence } from "@/components/dialog-presence";
import { KpiSkeleton } from "@/components/kpi/kpi-skeleton";
import { PageTab } from "@/components/page-tab";
import { PageTabs } from "@/components/page-tabs";
import { RelativeTime } from "@/components/relative-time";
import { SettingsButton } from "@/components/settings-button";
import { SkeletonText } from "@/components/skeleton-text";
import { StatsSection } from "@/components/stats-section";
import { canArchiveDevice } from "@/features/archive/model";
import { useMe } from "@/features/auth/use-me";
import { useBreadcrumbLabel } from "@/features/console/use-breadcrumb-label";
import { DEVICE_TABS, deviceLastSeen, deviceTitle, isDeviceLive } from "@/features/device/model";
import { useDeviceMeasurementsQuery, useDeviceQuery, useDeviceTelemetryVariantsQuery } from "@/features/device/queries";
import { DeviceAllowedLabel } from "@/features/device/ui/allowed-label";
import { LiveLabel } from "@/features/device/ui/live-label";
import { DeviceProtocolBadge } from "@/features/device/ui/protocol-badge";
import { DeviceProtocolNotice } from "@/features/device/ui/protocol-notice";
import { DeviceRoleLabel } from "@/features/device/ui/role-label";
import { DeviceSettingsDialog } from "@/features/device/ui/settings-dialog";
import { DeviceCsvButton } from "@/features/export/ui/device-csv-button";
import { DeviceLinksFrame } from "@/features/mesh-network/ui/device-links-frame";
import { DeviceNetworkKpis } from "@/features/mesh-network/ui/device-network-kpis";
import { DeviceTrackFrame } from "@/features/mesh-network/ui/device-track-frame";
import { DeviceTrafficFrame } from "@/features/mesh-network/ui/device-traffic-frame";
import { StatsRangeBar } from "@/features/mesh-network/ui/stats-range-bar";
import { canEditMesh, meshTitle } from "@/features/mesh/model";
import { useMeshQuery } from "@/features/mesh/queries";
import { EditMeshDialog } from "@/features/mesh/ui/edit-mesh-dialog";
import { useReadingsQualityQuery } from "@/features/readings/queries";
import { isNotFoundError } from "@/lib/not-found";
import { href, routes } from "@/router";
import { DeviceDashboardTab } from "./device-dashboard-tab";
import { QUALITY_START } from "./device-detail";
import { DeviceProcessingTab } from "./device-processing-tab";
import { DeviceStatusKpis } from "./device-status-kpis";
import { DeviceStatusTab } from "./device-status-tab";
import { useDeviceChannels } from "./use-device-channels";

const TAB_ICONS = { overview: RiDashboardLine, processing: RiFlowChart, network: RiSignalTowerLine };

export function DeviceDetailPage(): ReactElement {
  const { formatMessage } = useIntl();
  const { deviceUuid } = useParams({ from: routes.device });
  const [tab, setTab] = useQueryState("tab", parseAsStringLiteral(DEVICE_TABS).withDefault("overview"));
  const device = useDeviceQuery(deviceUuid);
  if (isNotFoundError(device.error)) {
    throw notFound();
  }
  const mesh = useMeshQuery(device.data?.mesh_id);
  const title = device.data
    ? deviceTitle(device.data)
    : device.isPending
      ? undefined
      : formatMessage({ id: "page.devices.detail.fallbackTitle", defaultMessage: "Device" });
  const meshName = mesh.data
    ? meshTitle(mesh.data)
    : mesh.isPending
      ? undefined
      : formatMessage({ id: "page.meshes.detail.fallbackTitle", defaultMessage: "Mesh" });
  useBreadcrumbLabel(
    title,
    device.data
      ? [
          { to: routes.meshes, label: formatMessage({ id: "console.footer.meshes", defaultMessage: "Meshes" }) },
          { to: href(routes.mesh, { meshId: device.data.mesh_id }), label: meshName },
          { to: routes.devices, label: formatMessage({ id: "console.footer.devices", defaultMessage: "Devices" }) },
        ]
      : undefined,
  );
  const seen = useDeviceMeasurementsQuery(deviceUuid);
  const variants = useDeviceTelemetryVariantsQuery(deviceUuid);
  const channels = useDeviceChannels(deviceUuid);
  const quality = useReadingsQualityQuery(deviceUuid, { start: QUALITY_START });
  const { me } = useMe();
  // A device on someone else's public mesh is read-only: no settings, no alarms.
  // False until the mesh loads, so write chrome never flashes for a viewer.
  const canEdit = mesh.data != null && canEditMesh(mesh.data, me);
  // Only on an operator's mesh, and only for its owner or a superuser.
  const canArchive = device.data != null && canEdit && canArchiveDevice(device.data, me, mesh.data?.owner_id);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [meshEditOpen, setMeshEditOpen] = useState(false);

  const tabLabels = {
    overview: formatMessage({ id: "page.devices.detail.tabs.overview", defaultMessage: "Overview" }),
    processing: formatMessage({ id: "page.devices.detail.tabs.processing", defaultMessage: "Processing" }),
    network: formatMessage({ id: "page.devices.detail.tabs.network", defaultMessage: "Network" }),
  };
  return (
    <>
      <DialogPresence>
        {settingsOpen && device.data && canEdit ? (
          <DeviceSettingsDialog device={device.data} onClose={() => setSettingsOpen(false)} />
        ) : null}
      </DialogPresence>
      <DialogPresence>
        {meshEditOpen && mesh.data && canEdit ? (
          <EditMeshDialog mesh={mesh.data} onClose={() => setMeshEditOpen(false)} />
        ) : null}
      </DialogPresence>
      <DetailHeader
        title={title}
        badges={
          device.data ? (
            <>
              <LiveLabel live={isDeviceLive(device.data)} />
              <DeviceRoleLabel device={device.data} />
              <DeviceAllowedLabel allowed={device.data.is_allowed} />
              <DeviceProtocolBadge device={device.data} />
            </>
          ) : null
        }
        refreshedAt={channels.readAt}
        actions={
          device.data && canEdit ? (
            <>
              <DeviceCsvButton device={device.data} />
              <SettingsButton
                className="shrink-0"
                label={formatMessage({ id: "page.devices.detail.editSettings", defaultMessage: "Edit settings" })}
                onClick={() => setSettingsOpen(true)}
              />
            </>
          ) : null
        }
      >
        {device.error ? null : (
          <>
            <DetailItem
              label={formatMessage({ id: "page.devices.detail.identity.lastSeen", defaultMessage: "Last seen" })}
              value={
                device.data ? <RelativeTime iso={deviceLastSeen(device.data)} /> : <SkeletonText className="w-24" />
              }
            />
            <DetailItem
              label={formatMessage({ id: "page.meshes.detail.fallbackTitle", defaultMessage: "Mesh" })}
              value={
                mesh.data ? (
                  <Link
                    to={routes.mesh}
                    params={{ meshId: mesh.data.id }}
                    className="text-body-medium text-text-primary underline underline-offset-2"
                  >
                    {meshTitle(mesh.data)}
                  </Link>
                ) : mesh.isPending ? (
                  <SkeletonText className="w-24" />
                ) : (
                  formatMessage({ id: "common.format.emDash", defaultMessage: "—" })
                )
              }
            />
            <DetailItem
              label={formatMessage({ id: "page.devices.detail.identity.nodeId", defaultMessage: "Node ID" })}
              value={
                device.data ? (
                  <span className="font-mono text-code select-all">{formatNodeId(device.data.node_id, "hex")}</span>
                ) : (
                  <SkeletonText className="w-24" />
                )
              }
            />
            {device.data?.hardware_type ? (
              <DetailItem
                label={formatMessage({ id: "page.devices.detail.identity.hardware", defaultMessage: "Hardware" })}
                value={device.data.hardware_type}
              />
            ) : null}
            {device.data?.firmware_version ? (
              <DetailItem
                label={formatMessage({ id: "page.devices.detail.identity.firmware", defaultMessage: "Firmware" })}
                value={device.data.firmware_version}
              />
            ) : null}
          </>
        )}
      </DetailHeader>
      {device.data ? (
        // The notice renders nothing on a matching protocol; don't leave its margin behind.
        <div className="mb-6 empty:hidden">
          <DeviceProtocolNotice device={device.data} onChangeMesh={canEdit ? () => setMeshEditOpen(true) : undefined} />
        </div>
      ) : null}
      <PageTabs
        value={tab}
        onChange={(next) => void setTab(next)}
        tabs={DEVICE_TABS.map((value) => ({ value, icon: TAB_ICONS[value], label: tabLabels[value] }))}
      >
        <PageTab value="overview" className="mt-6 flex flex-col gap-6">
          <StatsSection
            title={formatMessage({ id: "page.devices.detail.health.title", defaultMessage: "Device health" })}
          >
            <DeviceStatusKpis quality={quality.data} pending={quality.isPending} />
          </StatsSection>
          <DeviceDashboardTab
            deviceUuid={deviceUuid}
            device={device.data}
            channels={channels}
            canEdit={canEdit}
            canArchive={canArchive}
          />
          <DeviceStatusTab device={device} quality={quality} names={channels.names} canEdit={canEdit} />
        </PageTab>
        <PageTab value="processing" className="mt-6 flex flex-col gap-6">
          <DeviceProcessingTab
            device={device.data}
            channels={channels}
            variants={variants}
            seen={seen}
            canEdit={canEdit}
            canArchive={canArchive}
            meshOwnerId={mesh.data?.owner_id}
          />
        </PageTab>
        <PageTab value="network" className="mt-6 flex flex-col gap-6">
          {device.data ? (
            <>
              <StatsRangeBar
                description={formatMessage({
                  id: "page.devices.detail.network.scope",
                  defaultMessage:
                    "What this device sent over the radio, which nodes hear it and where it reported itself.",
                })}
              />
              <DeviceNetworkKpis device={device.data} />
              <DeviceLinksFrame
                device={device.data}
                onSetLocation={canEdit ? () => setSettingsOpen(true) : undefined}
              />
              <DeviceTrafficFrame device={device.data} />
              <DeviceTrackFrame device={device.data} />
            </>
          ) : device.isPending ? (
            <KpiSkeleton className="@md/page:grid-cols-2 @3xl/page:grid-cols-4" />
          ) : null}
        </PageTab>
      </PageTabs>
    </>
  );
}
