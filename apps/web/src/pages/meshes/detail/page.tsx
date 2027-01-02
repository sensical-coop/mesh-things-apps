import { RiArrowUpDownLine, RiDashboardLine, RiRouterLine, RiShareLine } from "@remixicon/react";
import { notFound, useNavigate, useParams } from "@tanstack/react-router";
import { parseAsBoolean, parseAsStringLiteral, useQueryState } from "nuqs";
import { lazy, Suspense, useEffect, useMemo, useRef, useState } from "react";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { DialogPresence } from "@/components/dialog-presence";
import { KpiSkeleton } from "@/components/kpi/kpi-skeleton";
import { PageTab } from "@/components/page-tab";
import { PageTabs } from "@/components/page-tabs";
import { SkeletonBlock } from "@/components/skeleton-block";
import { useMe } from "@/features/auth/use-me";
import { useBreadcrumbLabel } from "@/features/console/use-breadcrumb-label";
import { RegisterDeviceDialog } from "@/features/device/ui/register-device-dialog";
import { StatsTabSkeleton } from "@/features/mesh-network/ui/stats-tab-skeleton";
import { MESH_DEVICES_ANCHOR, MESH_TABS, problemFilter } from "@/features/mesh/devices-link";
import { canEditMesh, meshAttention, meshTitle } from "@/features/mesh/model";
import type { MeshProblem } from "@/features/mesh/model";
import { useMeshDevicesQuery, useMeshQuery } from "@/features/mesh/queries";
import { ConnectGatewayDialog } from "@/features/mesh/ui/connect-gateway-dialog";
import { DeleteMeshDialog } from "@/features/mesh/ui/delete-mesh-dialog";
import { EditMeshDialog } from "@/features/mesh/ui/edit-mesh-dialog";
import { isNotFoundError } from "@/lib/not-found";
import { changeTab } from "@/lib/page-transition";
import { routes } from "@/router";
import { MeshDetailHeader } from "./mesh-detail-header";
import { MeshDevicesTab } from "./mesh-devices-tab";
import { MeshOverviewTab } from "./mesh-overview-tab";
import { useMeshDeviceView } from "./use-mesh-device-view";

const MeshTrafficTab = lazy(() =>
  import("@/features/mesh-network/ui/traffic-tab").then(({ MeshTrafficTab }) => ({ default: MeshTrafficTab })),
);
const TopologySection = lazy(() =>
  import("@/features/mesh-network/ui/topology-section").then(({ TopologySection }) => ({ default: TopologySection })),
);

const TAB_ICONS = {
  overview: RiDashboardLine,
  devices: RiRouterLine,
  traffic: RiArrowUpDownLine,
  topology: RiShareLine,
};

export function MeshDetailPage(): ReactElement {
  const { formatMessage } = useIntl();
  const navigate = useNavigate();
  const { meshId } = useParams({ from: routes.mesh });
  const [tab, setTab] = useQueryState("tab", parseAsStringLiteral(MESH_TABS).withDefault("overview"));
  const mesh = useMeshQuery(meshId);
  const title = mesh.data
    ? meshTitle(mesh.data)
    : mesh.isPending
      ? undefined
      : formatMessage({ id: "page.meshes.detail.fallbackTitle", defaultMessage: "Mesh" });
  useBreadcrumbLabel(title);
  if (isNotFoundError(mesh.error)) {
    throw notFound();
  }
  const devices = useMeshDevicesQuery(meshId, { refresh: true });
  // Silence is judged when a list arrives, even one with nothing new in it: that is how a dead mesh looks.
  const now = devices.dataUpdatedAt;
  const { me } = useMe();
  const [registerOpen, setRegisterOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  // Someone else's public mesh is read-only: every write affordance hangs off this.
  const canEdit = mesh.data != null && canEditMesh(mesh.data, me);
  // A new mesh opens with `?connect=true`. Gateways of a mesh on a source connect to that source's broker.
  const [connecting, setConnecting] = useQueryState("connect", parseAsBoolean.withDefault(false));
  const canConnect = canEdit && mesh.data?.source_id === null;
  const connect = canConnect ? () => void setConnecting(true) : undefined;
  const attention = useMemo(() => devices.data && meshAttention(devices.data, now), [devices.data, now]);
  const view = useMeshDeviceView(devices.data, attention, now);
  const hasDevices = devices.isPending || !!devices.data?.length;

  // The table mounts with its tab, so it is focused once that has opened.
  const focusDevices = useRef(false);
  const showInTable = (problem: MeshProblem) => {
    void view.setRadio("all");
    view.filters.show([problemFilter(problem)]);
    focusDevices.current = true;
    changeTab(MESH_TABS, tab, "devices", () => void setTab("devices"));
  };
  useEffect(() => {
    const table = focusDevices.current ? document.getElementById(MESH_DEVICES_ANCHOR) : null;
    focusDevices.current = false;
    if (table) {
      table.scrollIntoView({ block: "start" });
      // A keyboard goes on from the list it asked for.
      table.tabIndex = -1;
      table.focus({ preventScroll: true });
    }
  }, [tab]);

  const tabLabels = {
    overview: formatMessage({ id: "page.meshes.detail.tabs.overview", defaultMessage: "Overview" }),
    devices: formatMessage({ id: "page.meshes.detail.tabs.devices", defaultMessage: "Devices" }),
    traffic: formatMessage({ id: "page.meshes.detail.tabs.traffic", defaultMessage: "Traffic" }),
    topology: formatMessage({ id: "page.meshes.detail.tabs.topology", defaultMessage: "Topology" }),
  };
  return (
    <>
      <MeshDetailHeader
        mesh={mesh}
        devices={devices}
        title={title}
        canEdit={canEdit}
        onRegister={() => setRegisterOpen(true)}
        onConnect={connect}
        onEdit={() => setEditOpen(true)}
        onDelete={() => setDeleteOpen(true)}
      />
      <PageTabs
        value={tab}
        onChange={(next) => void setTab(next)}
        tabs={MESH_TABS.map((value) => ({ value, icon: TAB_ICONS[value], label: tabLabels[value] }))}
      >
        <PageTab value="overview" keepMounted className="mt-6 flex flex-col gap-8">
          <MeshOverviewTab
            meshId={meshId}
            meshFailed={mesh.error != null}
            devices={devices}
            hasDevices={hasDevices}
            attention={attention}
            now={now}
            canEdit={canEdit}
            onConnect={connect}
            onShow={showInTable}
          />
        </PageTab>
        <PageTab value="devices" className="mt-6 flex flex-col gap-8">
          <MeshDevicesTab
            devices={devices}
            hasDevices={hasDevices}
            view={view}
            attention={attention}
            now={now}
            canEdit={canEdit}
            onConnect={connect}
            ownerId={mesh.data?.owner_id}
          />
        </PageTab>
        <PageTab value="traffic" className="mt-6">
          <Suspense
            fallback={
              <StatsTabSkeleton className="gap-8">
                <KpiSkeleton className="@md/page:grid-cols-2 @min-[57rem]/page:grid-cols-4" />
              </StatsTabSkeleton>
            }
          >
            <MeshTrafficTab meshId={meshId} devices={devices.data ?? []} />
          </Suspense>
        </PageTab>
        <PageTab value="topology" className="mt-6">
          <Suspense
            fallback={
              <StatsTabSkeleton className="gap-6">
                <KpiSkeleton tiles={3} className="@2xl/page:grid-cols-3" />
                <KpiSkeleton tiles={3} className="@2xl/page:grid-cols-3" />
                <SkeletonBlock className="h-152" />
              </StatsTabSkeleton>
            }
          >
            <TopologySection meshId={meshId} devices={devices.data ?? []} />
          </Suspense>
        </PageTab>
      </PageTabs>
      <DialogPresence>
        {registerOpen && mesh.data && canEdit ? (
          <RegisterDeviceDialog
            meshId={mesh.data.id}
            onClose={() => setRegisterOpen(false)}
            onRegistered={() => {
              setRegisterOpen(false);
              connect?.();
            }}
          />
        ) : null}
      </DialogPresence>
      <DialogPresence>
        {connecting && mesh.data && canConnect ? (
          <ConnectGatewayDialog
            mesh={mesh.data}
            listed={
              Boolean(mesh.data.discover_gateways) || !devices.data || devices.data.some((device) => device.is_gateway)
            }
            onClose={() => void setConnecting(null)}
          />
        ) : null}
      </DialogPresence>
      <DialogPresence>
        {editOpen && mesh.data && canEdit ? (
          <EditMeshDialog mesh={mesh.data} onClose={() => setEditOpen(false)} />
        ) : null}
      </DialogPresence>
      <DialogPresence>
        {deleteOpen && mesh.data ? (
          <DeleteMeshDialog
            mesh={mesh.data}
            onClose={() => setDeleteOpen(false)}
            onDeleted={() => navigate({ to: routes.meshes })}
          />
        ) : null}
      </DialogPresence>
    </>
  );
}
