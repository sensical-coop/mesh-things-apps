import type { MeasurementTypeRead } from "@mtt/contracts";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@mtt/ui/vendor/shadcn/tabs";
import { Link, notFound, useParams } from "@tanstack/react-router";
import { parseAsStringLiteral, useQueryState } from "nuqs";
import { useCallback, useMemo, useState } from "react";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { KpiSkeleton } from "@/components/kpi/kpi-skeleton";
import { RefreshedHint } from "@/components/refreshed-hint";
import { SettingsButton } from "@/components/settings-button";
import { SkeletonText } from "@/components/skeleton-text";
import { canArchiveDevice } from "@/features/archive/model";
import { useMe } from "@/features/auth/use-me";
import { deviceTitle } from "@/features/device/model";
import { useDeviceMeasurementsQuery, useDeviceQuery, useDeviceTelemetryVariantsQuery } from "@/features/device/queries";
import { DeviceProtocolBadge } from "@/features/device/ui/protocol-badge";
import { DeviceProtocolNotice } from "@/features/device/ui/protocol-notice";
import { DeviceRoleLabel } from "@/features/device/ui/role-label";
import { DeviceSettingsDialog } from "@/features/device/ui/settings-dialog";
import { DeviceSilentLabel } from "@/features/device/ui/silent-label";
import { DeviceCsvButton } from "@/features/export/ui/device-csv-button";
import { DeviceLinksFrame } from "@/features/mesh-network/ui/device-links-frame";
import { DeviceNetworkKpis } from "@/features/mesh-network/ui/device-network-kpis";
import { DeviceTrackFrame } from "@/features/mesh-network/ui/device-track-frame";
import { DeviceTrafficFrame } from "@/features/mesh-network/ui/device-traffic-frame";
import { StatsRangeBar } from "@/features/mesh-network/ui/stats-range-bar";
import { StatsSection } from "@/features/mesh-network/ui/stats-section";
import { canEditMesh, meshTitle } from "@/features/mesh/model";
import { useMeshQuery } from "@/features/mesh/queries";
import { EditMeshDialog } from "@/features/mesh/ui/edit-mesh-dialog";
import { useLatestReadingsQuery, useReadingsCatalogQuery, useReadingsQualityQuery } from "@/features/readings/queries";
import { useBreadcrumbLabel } from "@/hooks/use-breadcrumb-label";
import { isChartableMeasurement, isDerivedMeasurement } from "@/lib/measurement";
import { isNotFoundError } from "@/lib/not-found";
import { changeTab } from "@/lib/page-transition";
import { href, routes } from "@/router";
import { DeviceDashboardTab } from "./device-dashboard-tab";
import { COMPUTED_GROUP } from "./device-detail";
import type { ChartChannelGroup, LatestKpiGroup } from "./device-detail";
import { DeviceProcessingTab } from "./device-processing-tab";
import { DeviceStatusKpis } from "./device-status-kpis";
import { DeviceStatusTab } from "./device-status-tab";

const DEVICE_TABS = ["overview", "processing", "network"] as const;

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
  const catalog = useReadingsCatalogQuery();
  const seen = useDeviceMeasurementsQuery(deviceUuid);
  const variants = useDeviceTelemetryVariantsQuery(deviceUuid);
  const latest = useLatestReadingsQuery(deviceUuid);
  const quality = useReadingsQualityQuery(deviceUuid, { start: "-24h" });
  const names = useMemo(
    () => new globalThis.Map((catalog.data ?? []).map((m: MeasurementTypeRead) => [m.channel, m])),
    [catalog.data],
  );
  const { me } = useMe();
  // A device on someone else's public mesh is read-only: no settings, no alarms.
  // False until the mesh loads, so write chrome never flashes for a viewer.
  const canEdit = mesh.data != null && canEditMesh(mesh.data, me);
  // Only on an operator's mesh, and only for its owner or a superuser.
  const canArchive = device.data != null && canEdit && canArchiveDevice(device.data, me, mesh.data?.owner_id);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [meshEditOpen, setMeshEditOpen] = useState(false);

  const chartChannels = useMemo(() => {
    const fromLatest = (latest.data?.readings ?? [])
      .filter((reading) => isChartableMeasurement(reading))
      .map((reading) => reading.channel);
    const fromSeen = (seen.data ?? [])
      .filter((row) => isChartableMeasurement(row.measurement_type))
      .map((row) => row.measurement_type.channel);
    return [...new Set([...fromLatest, ...fromSeen])];
  }, [latest.data, seen.data]);

  const latestKpis = useMemo(
    () => (latest.data?.readings ?? []).filter((reading) => isChartableMeasurement(reading)),
    [latest.data],
  );

  // Shared by every grouping below: each channel belongs to exactly one
  // telemetry variant, discovered via `seen` (the per-device measurement
  // list, which is the only place carrying telemetry_variant_id).
  const variantIdByChannel = useMemo(
    () => new globalThis.Map((seen.data ?? []).map((row) => [row.measurement_type.channel, row.telemetry_variant_id])),
    [seen.data],
  );
  const variantById = useMemo(
    () => new globalThis.Map((variants.data ?? []).map((row) => [row.telemetry_variant.id, row.telemetry_variant])),
    [variants.data],
  );

  // Channels a blueprint derives get a group of their own, after what the device reports.
  const groupTitle = useCallback(
    (variantId: string): string => {
      if (variantId === COMPUTED_GROUP) {
        return formatMessage({ id: "page.devices.detail.computedGroup", defaultMessage: "Computed" });
      }
      const tv = variantId ? variantById.get(variantId) : undefined;
      return (
        tv?.name ??
        tv?.payload_kind ??
        formatMessage({ id: "page.devices.detail.dashboard.latest.other", defaultMessage: "Other" })
      );
    },
    [variantById, formatMessage],
  );

  const latestGroups = useMemo<Array<LatestKpiGroup>>(() => {
    const groups = new globalThis.Map<string, LatestKpiGroup>();
    const order: Array<string> = [];
    for (const reading of latestKpis) {
      const variantId = isDerivedMeasurement(reading)
        ? COMPUTED_GROUP
        : (variantIdByChannel.get(reading.channel) ?? "");
      if (!groups.has(variantId)) {
        groups.set(variantId, { key: variantId || "other", title: groupTitle(variantId), readings: [] });
        order.push(variantId);
      }
      groups.get(variantId)?.readings.push(reading);
    }
    return computedLast(order).flatMap((id) => {
      const group = groups.get(id);
      return group ? [group] : [];
    });
  }, [latestKpis, variantIdByChannel, groupTitle]);

  // Same grouping, applied to the History section's chart channels.
  const chartChannelGroups = useMemo<Array<ChartChannelGroup>>(() => {
    const groups = new globalThis.Map<string, ChartChannelGroup>();
    const order: Array<string> = [];
    for (const channel of chartChannels) {
      const variantId = isDerivedMeasurement({ channel }) ? COMPUTED_GROUP : (variantIdByChannel.get(channel) ?? "");
      if (!groups.has(variantId)) {
        groups.set(variantId, { key: variantId || "other", title: groupTitle(variantId), channels: [] });
        order.push(variantId);
      }
      groups.get(variantId)?.channels.push(channel);
    }
    return computedLast(order).flatMap((id) => {
      const group = groups.get(id);
      return group ? [group] : [];
    });
  }, [chartChannels, variantIdByChannel, groupTitle]);

  return (
    <>
      {device.data && canEdit ? (
        <DeviceSettingsDialog device={device.data} open={settingsOpen} onClose={() => setSettingsOpen(false)} />
      ) : null}
      {mesh.data && canEdit ? (
        <EditMeshDialog
          key={mesh.data.id}
          mesh={mesh.data}
          open={meshEditOpen}
          onClose={() => setMeshEditOpen(false)}
        />
      ) : null}
      <Tabs
        className="flex flex-col gap-0"
        value={tab}
        onValueChange={(value) => {
          const next = DEVICE_TABS.find((name) => name === value);
          if (next) {
            changeTab(DEVICE_TABS, tab, next, () => void setTab(next));
          }
        }}
      >
        <div className="flex min-w-0 flex-col gap-3 @lg/page:flex-row @lg/page:items-end @lg/page:justify-between">
          <div className="flex min-w-0 flex-col gap-1">
            <div className="flex flex-wrap items-center gap-x-2 text-caption-1-regular text-text-secondary">
              {mesh.data ? (
                <Link to={routes.mesh} params={{ meshId: mesh.data.id }} className="hover:text-text-primary">
                  {meshTitle(mesh.data)}
                </Link>
              ) : mesh.isPending && !device.error ? (
                <span>
                  <SkeletonText className="w-32" />
                </span>
              ) : null}
              <RefreshedHint at={latest.dataUpdatedAt} />
            </div>
            <div className="flex min-w-0 flex-wrap items-center gap-2">
              <h1 className="min-w-0 text-title-2-semibold text-balance wrap-break-word text-text-primary">
                {title ?? <SkeletonText className="w-48" />}
              </h1>
              {device.data ? <DeviceSilentLabel device={device.data} /> : null}
              {device.data ? <DeviceRoleLabel device={device.data} /> : null}
              {device.data ? <DeviceProtocolBadge device={device.data} /> : null}
            </div>
          </div>
          {device.data && canEdit ? (
            <div className="flex shrink-0 flex-wrap gap-2 @lg/page:-my-1.25">
              <DeviceCsvButton device={device.data} />
              <SettingsButton
                size="small"
                className="shrink-0"
                label={formatMessage({ id: "page.devices.detail.editSettings", defaultMessage: "Edit settings" })}
                onClick={() => setSettingsOpen(true)}
              />
            </div>
          ) : null}
        </div>
        {device.data ? (
          // The notice renders nothing on a matching protocol; don't leave its margin behind.
          <div className="mt-6 empty:hidden">
            <DeviceProtocolNotice
              device={device.data}
              onChangeMesh={canEdit ? () => setMeshEditOpen(true) : undefined}
            />
          </div>
        ) : null}
        <TabsList className="mt-6 p-0">
          <TabsTrigger value="overview" className="px-4 py-1.5 text-body-medium">
            {formatMessage({ id: "page.devices.detail.tabs.overview", defaultMessage: "Overview" })}
          </TabsTrigger>
          <TabsTrigger value="processing" className="px-4 py-1.5 text-body-medium">
            {formatMessage({ id: "page.devices.detail.tabs.processing", defaultMessage: "Processing" })}
          </TabsTrigger>
          <TabsTrigger value="network" className="px-4 py-1.5 text-body-medium">
            {formatMessage({ id: "page.devices.detail.tabs.network", defaultMessage: "Network" })}
          </TabsTrigger>
        </TabsList>
        <TabsContent data-page-tab value="overview" className="mt-6 flex flex-col gap-6">
          <StatsSection
            title={formatMessage({ id: "page.devices.detail.health.title", defaultMessage: "Device health" })}
          >
            <DeviceStatusKpis
              device={device.data}
              quality={quality.data}
              pending={device.isPending || quality.isPending}
            />
          </StatsSection>
          <DeviceDashboardTab
            deviceUuid={deviceUuid}
            device={device.data}
            ready={Boolean(device.data)}
            latestPending={latest.isPending}
            readAt={latest.dataUpdatedAt}
            latestGroups={latestGroups}
            chartChannels={chartChannels}
            chartChannelGroups={chartChannelGroups}
            names={names}
            modules={variants.data ?? []}
            measurements={seen.data ?? []}
            canEdit={canEdit}
            canArchive={canArchive}
          />
          <DeviceStatusTab device={device} quality={quality} names={names} canEdit={canEdit} />
        </TabsContent>
        <TabsContent data-page-tab value="processing" className="mt-6 flex flex-col gap-6">
          <DeviceProcessingTab
            device={device}
            variants={variants}
            seen={seen}
            canEdit={canEdit}
            canArchive={canArchive}
            meshOwnerId={mesh.data?.owner_id}
            latest={latest.data?.readings ?? []}
          />
        </TabsContent>
        <TabsContent data-page-tab value="network" className="mt-6 flex flex-col gap-6">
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
        </TabsContent>
      </Tabs>
    </>
  );
}

function computedLast(order: Array<string>): Array<string> {
  return [...order.filter((id) => id !== COMPUTED_GROUP), ...order.filter((id) => id === COMPUTED_GROUP)];
}
