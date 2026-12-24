import type { DeviceRead } from "@mtt/contracts";
import { matchesListQuery } from "@mtt/contracts/list-filter";
import { isSilent } from "@mtt/domain/shared/silence";
import { DataTable } from "@mtt/ui/components/data-table";
import { Button } from "@mtt/ui/vendor/boardui/base/buttons/button";
import { createFilterQuery, createFilterRule } from "@mtt/ui/vendor/reui/filters/filters-query";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@mtt/ui/vendor/shadcn/tabs";
import {
  RiAddLine,
  RiBroadcastLine,
  RiCodeSSlashLine,
  RiRouterLine,
  RiTimeLine,
  RiUserStarLine,
} from "@remixicon/react";
import { Link, notFound, useNavigate, useParams } from "@tanstack/react-router";
import { legacyCreateColumnHelper } from "@tanstack/react-table/legacy";
import { parseAsStringLiteral, useQueryState } from "nuqs";
import { lazy, Suspense, useMemo, useState } from "react";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { DeleteButton } from "@/components/delete-button";
import { FullScreenDialog } from "@/components/full-screen-dialog";
import { KpiSkeleton } from "@/components/kpi/kpi-skeleton";
import { ListFrame } from "@/components/list-frame";
import { PanelFrame } from "@/components/panel-frame";
import { RefreshedHint } from "@/components/refreshed-hint";
import { RelativeTime } from "@/components/relative-time";
import { SettingsButton } from "@/components/settings-button";
import { SkeletonBlock } from "@/components/skeleton-block";
import { SkeletonText } from "@/components/skeleton-text";
import { SmartFilterToolbar } from "@/components/smart-filter-toolbar";
import { StatusCopy } from "@/components/status-copy";
import { canArchiveDevice } from "@/features/archive/model";
import { ArchiveButton } from "@/features/archive/ui/archive-button";
import { useOwnerDirectory } from "@/features/auth/use-owner-directory";
import { deviceLastSeen, devicePosition, deviceTitle, isDeviceLive, silentFirst } from "@/features/device/model";
import { DeviceAllowedLabel } from "@/features/device/ui/allowed-label";
import { DeviceFirmwareCell } from "@/features/device/ui/firmware-cell";
import { DeviceKindLabel } from "@/features/device/ui/kind-label";
import { RegisterDeviceDialog } from "@/features/device/ui/register-device-dialog";
import { DeviceSettingsDialog } from "@/features/device/ui/settings-dialog";
import { DeviceSilentLabel } from "@/features/device/ui/silent-label";
import { useBulkAllow } from "@/features/device/use-bulk-allow";
import { useTelemetryVariantOptions } from "@/features/device/use-telemetry-variant-options";
import { MeshOverviewKpis } from "@/features/mesh-network/ui/mesh-overview-kpis";
import { StatsSection } from "@/features/mesh-network/ui/stats-section";
import { StatsTabSkeleton } from "@/features/mesh-network/ui/stats-tab-skeleton";
import { canEditMesh, meshStatus, meshTermsStanding, meshTitle } from "@/features/mesh/model";
import { useMeshDevicesQuery, useMeshQuery } from "@/features/mesh/queries";
import { DeleteMeshDialog } from "@/features/mesh/ui/delete-mesh-dialog";
import { EditMeshDialog } from "@/features/mesh/ui/edit-mesh-dialog";
import { FleetMap } from "@/features/mesh/ui/fleet-map";
import { MeshAccessLabel } from "@/features/mesh/ui/mesh-access-label";
import { MeshAttentionPanel } from "@/features/mesh/ui/mesh-attention-panel";
import type { DeviceFilter } from "@/features/mesh/ui/mesh-attention-panel";
import { MeshComposition } from "@/features/mesh/ui/mesh-composition";
import { MeshKeyButton } from "@/features/mesh/ui/mesh-key-button";
import { MeshProtocolLabel } from "@/features/mesh/ui/mesh-protocol-label";
import { MeshProtocolNotice } from "@/features/mesh/ui/mesh-protocol-notice";
import { MeshSourceLabel } from "@/features/mesh/ui/mesh-source-label";
import { MeshStatusLabel } from "@/features/mesh/ui/mesh-status-label";
import { MeshTermsNotice } from "@/features/mesh/ui/mesh-terms-notice";
import { useSourcesQuery } from "@/features/source/queries";
import { useMeshTermsQuery } from "@/features/terms/queries";
import { useTermsEnforced } from "@/features/terms/use-terms-enforced";
import { useBreadcrumbLabel } from "@/hooks/use-breadcrumb-label";
import { useDataTableLabels } from "@/hooks/use-data-table-labels";
import { useSmartFilters } from "@/hooks/use-smart-filters";
import type { FilterSpec } from "@/hooks/use-smart-filters";
import { useTranslatedFilterLabels } from "@/hooks/use-translated-filter-labels";
import { useTranslatedFilterOperatorLabels } from "@/hooks/use-translated-filter-operator-labels";
import { isNotFoundError } from "@/lib/not-found";
import { pageActionClass, pageHeadingClass } from "@/lib/page-heading";
import { changeTab } from "@/lib/page-transition";
import { routes } from "@/router";

// Their charts and graph load when the tab is opened, not with the page.
const MeshTrafficTab = lazy(() =>
  import("@/features/mesh-network/ui/traffic-tab").then(({ MeshTrafficTab }) => ({ default: MeshTrafficTab })),
);
const MeshTopologyTab = lazy(() =>
  import("@/features/mesh-network/ui/topology-tab").then(({ MeshTopologyTab }) => ({ default: MeshTopologyTab })),
);

const col = legacyCreateColumnHelper<DeviceRead>();

const MESH_TABS = ["overview", "traffic", "topology"] as const;
const MAP_RADIO = ["all", "live", "silent"] as const;
type MapRadio = (typeof MAP_RADIO)[number];

export function MeshDetailPage(): ReactElement {
  const { formatMessage, formatDate } = useIntl();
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
  const tableLabels = useDataTableLabels();
  if (isNotFoundError(mesh.error)) {
    throw notFound();
  }
  const devices = useMeshDevicesQuery(meshId, { refresh: true });
  // Silence is judged when a list arrives, even one with nothing new in it: that is how a dead mesh looks.
  const now = devices.dataUpdatedAt;
  const { me, isOperator, ownerName } = useOwnerDirectory();
  const sources = useSourcesQuery(isOperator);
  const [open, setOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [settingsDevice, setSettingsDevice] = useState<DeviceRead | null>(null);
  // Someone else's public mesh is read-only: every write affordance hangs off this.
  const canEdit = mesh.data != null && canEditMesh(mesh.data, me);
  const bulkAllow = useBulkAllow(() => canEdit);
  // A self-hosted instance asks for no terms: no chip, no notice.
  const termsEnforced = useTermsEnforced() === true;
  const meshTerms = useMeshTermsQuery(termsEnforced);
  const termsStanding =
    termsEnforced && mesh.data ? meshTermsStanding(mesh.data, meshTerms.data?.version, new Date()) : null;
  const meshState = mesh.data
    ? meshStatus(mesh.data, {
        termsEnforced,
        currentTermsVersion: meshTerms.data?.version,
        sourceStatus: mesh.data.source_id
          ? sources.data?.find((source) => source.id === mesh.data.source_id)?.status
          : undefined,
        now: new Date(),
      })
    : null;

  const plotted = useMemo(
    () =>
      (devices.data ?? []).flatMap((device) => {
        const position = devicePosition(device);
        return position ? [{ device, lng: position[0], lat: position[1] }] : [];
      }),
    [devices.data],
  );
  const [mapRadio, setMapRadio] = useState<MapRadio>("live");
  const live = useMemo(() => plotted.filter(({ device }) => isDeviceLive(device, now)), [plotted, now]);
  const mapCounts: Record<MapRadio, number> = {
    all: plotted.length,
    live: live.length,
    silent: plotted.length - live.length,
  };
  // A state left with no devices falls back to all, so the map (and this filter on it) never vanishes.
  const shownRadio = mapCounts[mapRadio] ? mapRadio : "all";
  const mapPoints = useMemo(
    () =>
      shownRadio === "all"
        ? plotted
        : shownRadio === "live"
          ? live
          : plotted.filter(({ device }) => !isDeviceLive(device, now)),
    [shownRadio, plotted, live, now],
  );
  const mapRadioLabels: Record<MapRadio, string> = {
    all: formatMessage({ id: "page.meshes.detail.fleet.all", defaultMessage: "All" }),
    live: formatMessage({ id: "feature.device.silentBadge.live", defaultMessage: "Live" }),
    silent: formatMessage({ id: "feature.device.silentBadge.silent", defaultMessage: "Silent" }),
  };
  const mapFilter = (
    <Tabs
      value={shownRadio}
      onValueChange={(value) => {
        if ((MAP_RADIO as ReadonlyArray<string>).includes(value as string)) {
          setMapRadio(value as MapRadio);
        }
      }}
    >
      <TabsList
        className="p-1 shadow-card"
        aria-label={formatMessage({ id: "page.meshes.detail.devices.columns.radio", defaultMessage: "Radio" })}
      >
        {MAP_RADIO.map((value) => (
          <TabsTrigger key={value} value={value} disabled={!mapCounts[value]} className="gap-1.5 px-3 py-1">
            {mapRadioLabels[value]}
            <span className="text-text-tertiary tabular-nums">{mapCounts[value]}</span>
          </TabsTrigger>
        ))}
      </TabsList>
    </Tabs>
  );

  const filterLabels = useTranslatedFilterLabels();
  const filterOperatorLabels = useTranslatedFilterOperatorLabels();
  const variantOptions = useTelemetryVariantOptions();
  // Same keys as the devices list, so a filtered URL reads the same on both pages.
  const specs = useMemo<Array<FilterSpec>>(
    () => [
      {
        key: "label",
        urlKey: "label",
        label: formatMessage({ id: "page.devices.list.filters.label", defaultMessage: "Label" }),
        type: "text",
      },
      {
        key: "is_gateway",
        urlKey: "is_gateway",
        label: formatMessage({ id: "page.devices.list.filters.role", defaultMessage: "Role" }),
        type: "select",
        options: [
          {
            value: "true",
            label: formatMessage({ id: "page.devices.list.filters.roleGateway", defaultMessage: "Gateway" }),
          },
          {
            value: "false",
            label: formatMessage({ id: "page.devices.list.filters.roleNode", defaultMessage: "Node" }),
          },
        ],
      },
      {
        key: "is_allowed",
        urlKey: "is_allowed",
        label: formatMessage({ id: "page.devices.list.filters.allowed", defaultMessage: "Allowed" }),
        type: "select",
        options: [
          {
            value: "true",
            label: formatMessage({ id: "page.devices.list.filters.allowedTrue", defaultMessage: "Allowed" }),
          },
          {
            value: "false",
            label: formatMessage({ id: "page.devices.list.filters.allowedFalse", defaultMessage: "Blocked" }),
          },
        ],
      },
      {
        key: "radio",
        urlKey: "radio",
        label: formatMessage({ id: "page.meshes.detail.devices.columns.radio", defaultMessage: "Radio" }),
        type: "select",
        options: [
          { value: "live", label: formatMessage({ id: "feature.device.silentBadge.live", defaultMessage: "Live" }) },
          {
            value: "silent",
            label: formatMessage({ id: "feature.device.silentBadge.silent", defaultMessage: "Silent" }),
          },
        ],
      },
      {
        key: "protocol_mismatch",
        urlKey: "protocol_mismatch",
        label: formatMessage({ id: "page.meshes.detail.devices.filters.protocol", defaultMessage: "Protocol" }),
        type: "select",
        options: [
          {
            value: "false",
            label: formatMessage({
              id: "page.meshes.detail.devices.filters.protocolMesh",
              defaultMessage: "The mesh's",
            }),
          },
          {
            value: "true",
            label: formatMessage({ id: "page.meshes.detail.devices.filters.protocolOther", defaultMessage: "Another" }),
          },
        ],
      },
      ...(variantOptions.length
        ? [
            {
              key: "telemetry_variant",
              urlKey: "telemetry",
              label: formatMessage({ id: "page.devices.list.filters.telemetry", defaultMessage: "Telemetry" }),
              type: "multiselect" as const,
              options: variantOptions,
            },
          ]
        : []),
    ],
    [variantOptions, formatMessage],
  );
  const filters = useSmartFilters({ specs });
  const ranked = useMemo(() => silentFirst(devices.data ?? [], now), [devices.data, now]);
  const shownDevices = ranked.filter((device) =>
    matchesListQuery((field) => {
      switch (field) {
        case "label":
          return deviceTitle(device);
        case "is_gateway":
          return String(device.is_gateway);
        case "is_allowed":
          return String(device.is_allowed);
        case "radio":
          return isSilent(deviceLastSeen(device), device.publish_interval_seconds) ? "silent" : "live";
        case "protocol_mismatch":
          return String(device.protocol_mismatch);
        case "telemetry_variant":
          return device.telemetry_variant_ids;
        default:
          return undefined;
      }
    }, filters.queryString),
  );
  const showInTable = (filter: DeviceFilter) => {
    filters.onChange(
      createFilterQuery(
        Object.entries(filter).map(([key, value]) =>
          createFilterRule({ id: `url-${key}`, path: [key], operator: "is", value }),
        ),
      ),
    );
    document.getElementById("mesh-devices")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const columns = useMemo(
    () => [
      col.accessor((row) => deviceTitle(row), {
        id: "device",
        header: formatMessage({ id: "page.meshes.detail.devices.columns.device", defaultMessage: "Device" }),
        size: 240,
        meta: { icon: RiRouterLine },
        cell: (info) => (
          <span className="flex items-center gap-2">
            <Link
              to={routes.device}
              params={{ deviceUuid: info.row.original.uuid }}
              className="oa-row-link min-w-0 truncate rounded-full outline-hidden hover:text-accent-600 focus-visible:ring-2 focus-visible:ring-border-focus-ring"
            >
              {info.getValue()}
            </Link>
            <DeviceAllowedLabel allowed={info.row.original.is_allowed} />
          </span>
        ),
      }),
      col.accessor("is_gateway", {
        header: formatMessage({ id: "page.meshes.detail.devices.columns.role", defaultMessage: "Role" }),
        meta: { icon: RiUserStarLine },
        cell: (info) => <DeviceKindLabel isGateway={info.getValue()} />,
      }),
      col.accessor((row) => Number(isDeviceLive(row)), {
        id: "radio",
        header: formatMessage({ id: "page.meshes.detail.devices.columns.radio", defaultMessage: "Radio" }),
        size: 120,
        meta: { icon: RiBroadcastLine },
        cell: (info) => <DeviceSilentLabel device={info.row.original} />,
      }),
      col.accessor("firmware_version", {
        header: formatMessage({ id: "page.meshes.detail.devices.columns.firmware", defaultMessage: "Firmware" }),
        size: 130,
        meta: { icon: RiCodeSSlashLine },
        cell: (info) => <DeviceFirmwareCell device={info.row.original} />,
      }),
      col.accessor(deviceLastSeen, {
        id: "last_seen",
        header: formatMessage({ id: "page.meshes.detail.devices.columns.lastSeen", defaultMessage: "Last seen" }),
        size: 170,
        meta: { icon: RiTimeLine },
        cell: (info) => (
          <span className="text-text-secondary">
            <RelativeTime iso={info.getValue()} />
          </span>
        ),
      }),
      col.display({
        id: "actions",
        enableSorting: false,
        header: () => (
          <span className="sr-only">
            {formatMessage({ id: "page.meshes.detail.devices.columns.actions", defaultMessage: "Actions" })}
          </span>
        ),
        size: 110,
        meta: { align: "end", pinned: true },
        cell: ({ row }) => (
          <div className="flex justify-end gap-2">
            {canEdit ? (
              <SettingsButton
                label={formatMessage({ id: "page.devices.detail.editSettings", defaultMessage: "Edit settings" })}
                onClick={() => setSettingsDevice(row.original)}
              />
            ) : null}
            {canArchiveDevice(row.original, me, mesh.data?.owner_id) ? <ArchiveButton device={row.original} /> : null}
          </div>
        ),
      }),
    ],
    [formatMessage, canEdit, me, mesh.data?.owner_id],
  );

  return (
    <>
      <div className={pageHeadingClass}>
        <div className="flex min-w-0 flex-col gap-1">
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            <h1 className="min-w-0 text-title-2-semibold wrap-break-word text-text-primary">
              {title ?? <SkeletonText className="w-48" />}
            </h1>
            {meshState && meshState.kind !== "hidden" ? <MeshStatusLabel status={meshState} /> : null}
          </div>
          {mesh.isPending ? (
            <p className="text-caption-1-regular">
              <SkeletonText className="w-80" />
            </p>
          ) : null}
          {mesh.data ? (
            <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-caption-1-regular text-text-secondary">
              <MeshAccessLabel mesh={mesh.data} />
              <MeshProtocolLabel mesh={mesh.data} />
              {/* Only a bridged mesh says so; the default broker is the norm. */}
              {mesh.data.source_id ? (
                <span>
                  {formatMessage({ id: "page.meshes.list.columns.source", defaultMessage: "Source" })}{" "}
                  <span className="text-text-primary">
                    <MeshSourceLabel mesh={mesh.data} sources={sources.data ?? []} />
                  </span>
                </span>
              ) : null}
              {/* Without a label the title already is the channel ID. */}
              {meshTitle(mesh.data) !== mesh.data.channel_id ? (
                <span>
                  {formatMessage({ id: "page.meshes.detail.channelId", defaultMessage: "Channel ID" })}{" "}
                  <span className="font-mono break-all text-text-primary">{mesh.data.channel_id}</span>
                </span>
              ) : null}
              <span>
                {formatMessage(
                  { id: "page.meshes.detail.createdOn", defaultMessage: "Created {date}" },
                  { date: formatDate(mesh.data.created_at, { dateStyle: "medium" }) },
                )}
              </span>
              {termsEnforced && mesh.data.terms_expires_at ? (
                <span>
                  {formatMessage(
                    { id: "page.meshes.detail.termsUntil", defaultMessage: "Terms until {date}" },
                    { date: formatDate(mesh.data.terms_expires_at, { dateStyle: "medium" }) },
                  )}
                </span>
              ) : null}
              {me && mesh.data.owner_id !== me.id ? (
                <span>
                  {formatMessage(
                    { id: "page.meshes.detail.ownedBy", defaultMessage: "Owned by {name}" },
                    { name: ownerName(mesh.data.owner_id) },
                  )}
                </span>
              ) : null}
              <RefreshedHint at={devices.dataUpdatedAt} />
            </p>
          ) : null}
        </div>
        {canEdit || mesh.data?.psk_b64 ? (
          <div className={pageActionClass}>
            {mesh.data?.psk_b64 ? <MeshKeyButton psk={mesh.data.psk_b64} /> : null}
            {canEdit ? (
              <>
                <Button type="button" size="small" leadingIcon={RiAddLine} onClick={() => setOpen(true)}>
                  {formatMessage({ id: "page.meshes.detail.registerGateway", defaultMessage: "Register gateway" })}
                </Button>
                <SettingsButton
                  size="small"
                  label={formatMessage({ id: "page.meshes.list.edit", defaultMessage: "Edit mesh" })}
                  onClick={() => setEditOpen(true)}
                />
                <DeleteButton
                  size="small"
                  label={formatMessage({ id: "page.meshes.list.delete", defaultMessage: "Delete mesh" })}
                  onClick={() => setDeleteOpen(true)}
                />
              </>
            ) : null}
          </div>
        ) : null}
      </div>
      {mesh.data && termsStanding ? (
        <MeshTermsNotice
          mesh={mesh.data}
          standing={termsStanding}
          canRenew={me !== undefined && mesh.data.owner_id === me.id}
        />
      ) : null}
      {mesh.data ? (
        <MeshProtocolNotice
          mesh={mesh.data}
          mismatched={(devices.data ?? []).filter((device) => device.protocol_mismatch).length}
          onChange={canEdit ? () => setEditOpen(true) : undefined}
        />
      ) : null}
      <Tabs
        className="flex flex-col gap-0"
        value={tab}
        onValueChange={(value) => {
          const next = MESH_TABS.find((name) => name === value);
          if (next) {
            changeTab(MESH_TABS, tab, next, () => void setTab(next));
          }
        }}
      >
        <TabsList className="p-1">
          <TabsTrigger value="overview" className="px-4 py-1.5 text-body-medium">
            {formatMessage({ id: "page.meshes.detail.tabs.overview", defaultMessage: "Overview" })}
          </TabsTrigger>
          <TabsTrigger value="traffic" className="px-4 py-1.5 text-body-medium">
            {formatMessage({ id: "page.meshes.detail.tabs.traffic", defaultMessage: "Traffic" })}
          </TabsTrigger>
          <TabsTrigger value="topology" className="px-4 py-1.5 text-body-medium">
            {formatMessage({ id: "page.meshes.detail.tabs.topology", defaultMessage: "Topology" })}
          </TabsTrigger>
        </TabsList>
        <TabsContent data-page-tab value="overview" keepMounted className="mt-6 flex flex-col gap-8">
          {mesh.error ? (
            <StatusCopy>
              {formatMessage({
                id: "page.meshes.detail.error",
                defaultMessage: "This mesh is not in the inventory, or the API is unreachable.",
              })}
            </StatusCopy>
          ) : null}
          <div className="grid gap-3 @4xl/page:grid-cols-3">
            <MeshAttentionPanel
              title={
                // As tall as the full screen button across from it, so both panels start level.
                <h2 className="flex items-center @4xl/page:min-h-9">
                  {formatMessage({ id: "page.meshes.detail.attention.title", defaultMessage: "Needs attention" })}
                </h2>
              }
              devices={devices.data}
              now={now}
              onShow={showInTable}
            />
            <PanelFrame
              title={
                <span className="flex items-center @4xl/page:min-h-9">
                  {formatMessage({ id: "page.meshes.detail.fleet.title", defaultMessage: "Fleet" })}
                </span>
              }
              action={
                plotted.length ? (
                  <FullScreenDialog
                    title={formatMessage({ id: "page.meshes.detail.fleet.title", defaultMessage: "Fleet" })}
                  >
                    <FleetMap key={shownRadio} points={mapPoints} controls={mapFilter} className="size-full" />
                  </FullScreenDialog>
                ) : undefined
              }
              className="@4xl/page:col-span-2"
              flush={plotted.length > 0 || devices.isPending}
            >
              {plotted.length ? (
                // Remount on a filter change so the map fits the points it now shows.
                <FleetMap key={shownRadio} points={mapPoints} controls={mapFilter} className="min-h-112 flex-1" />
              ) : devices.isPending ? (
                // Taller than the map by what the full screen button adds to the header, except where the title already leaves it room.
                <SkeletonBlock className="min-h-116 flex-1 @4xl/page:min-h-112" />
              ) : (
                <StatusCopy>
                  {formatMessage({
                    id: "page.meshes.detail.fleet.noneToPlot",
                    defaultMessage: "Register coordinates on a device to plot the mesh.",
                  })}
                </StatusCopy>
              )}
            </PanelFrame>
          </div>
          <StatsSection
            title={formatMessage({ id: "page.meshes.detail.overview.last24h", defaultMessage: "Last 24 hours" })}
          >
            <MeshOverviewKpis meshId={meshId} devices={devices.data} />
          </StatsSection>
          {devices.isPending || devices.data?.length ? (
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
          <ListFrame
            id="mesh-devices"
            heading="h2"
            title={formatMessage({ id: "page.meshes.detail.devices.title", defaultMessage: "Devices" })}
            toolbar={
              devices.isPending || devices.data?.length ? (
                <SmartFilterToolbar filters={filters} labels={filterLabels} operatorLabels={filterOperatorLabels} />
              ) : undefined
            }
            description={
              devices.isPending ? (
                <SkeletonText className="w-56" />
              ) : devices.data?.length && filters.active ? (
                formatMessage(
                  {
                    id: "page.meshes.detail.devices.filteredCount",
                    defaultMessage: "{shown, number} of {total, plural, one {# device} other {# devices}} match.",
                  },
                  { shown: shownDevices.length, total: devices.data.length },
                )
              ) : devices.data?.length ? (
                formatMessage(
                  {
                    id: "page.meshes.detail.devices.count",
                    defaultMessage:
                      "{total, plural, one {# device} other {# devices}}: {gateways, plural, one {# gateway} other {# gateways}} and {nodes, plural, one {# node} other {# nodes}}.",
                  },
                  {
                    total: devices.data.length,
                    gateways: devices.data.filter((d) => d.is_gateway).length,
                    nodes: devices.data.filter((d) => !d.is_gateway).length,
                  },
                )
              ) : (
                formatMessage({
                  id: "page.meshes.detail.devices.none",
                  defaultMessage: "No devices registered on this mesh.",
                })
              )
            }
          >
            {devices.isPending || devices.data?.length ? (
              <DataTable
                id="mesh-devices"
                data={devices.data && shownDevices}
                columns={columns}
                getRowId={(row) => row.uuid}
                pageResetKey={filters.queryString}
                selection={bulkAllow.selection}
                {...tableLabels}
                empty={formatMessage({
                  id: "page.meshes.detail.devices.noMatch",
                  defaultMessage: "No devices on this mesh match these filters.",
                })}
              />
            ) : null}
            {devices.data && devices.data.length === 0 ? (
              <div className="p-4">
                <StatusCopy>
                  {canEdit
                    ? formatMessage({
                        id: "page.meshes.detail.devices.registerHint",
                        defaultMessage: "Register a node or gateway to start decoding traffic.",
                      })
                    : formatMessage({
                        id: "page.meshes.detail.devices.empty",
                        defaultMessage: "No devices on this mesh yet.",
                      })}
                </StatusCopy>
              </div>
            ) : null}
          </ListFrame>
        </TabsContent>
        <TabsContent data-page-tab value="traffic" className="mt-6">
          <Suspense
            fallback={
              <StatsTabSkeleton className="gap-8">
                <KpiSkeleton className="@md/page:grid-cols-2 @min-[57rem]/page:grid-cols-4" />
              </StatsTabSkeleton>
            }
          >
            <MeshTrafficTab meshId={meshId} devices={devices.data ?? []} />
          </Suspense>
        </TabsContent>
        <TabsContent data-page-tab value="topology" className="mt-6">
          <Suspense
            fallback={
              <StatsTabSkeleton className="gap-6">
                <KpiSkeleton tiles={3} className="@2xl/page:grid-cols-3" />
                <KpiSkeleton tiles={3} className="@2xl/page:grid-cols-3" />
                <SkeletonBlock className="h-152" />
              </StatsTabSkeleton>
            }
          >
            <MeshTopologyTab meshId={meshId} devices={devices.data ?? []} />
          </Suspense>
        </TabsContent>
      </Tabs>
      {mesh.data && canEdit ? (
        <RegisterDeviceDialog meshId={mesh.data.id} open={open} onClose={() => setOpen(false)} />
      ) : null}
      {mesh.data && canEdit ? (
        <EditMeshDialog key={mesh.data.id} mesh={mesh.data} open={editOpen} onClose={() => setEditOpen(false)} />
      ) : null}
      <DeleteMeshDialog
        mesh={deleteOpen ? (mesh.data ?? null) : null}
        onClose={() => setDeleteOpen(false)}
        onDeleted={() => navigate({ to: routes.meshes })}
      />
      {bulkAllow.dialog}
      {settingsDevice ? (
        <DeviceSettingsDialog device={settingsDevice} open onClose={() => setSettingsDevice(null)} />
      ) : null}
    </>
  );
}
