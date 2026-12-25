import type { DeviceRead } from "@mtt/contracts";
import { matchesListQuery } from "@mtt/contracts/list-filter";
import { DataTable } from "@mtt/ui/components/data-table";
import { Button } from "@mtt/ui/vendor/boardui/base/buttons/button";
import { createFilterQuery, createFilterRule } from "@mtt/ui/vendor/reui/filters/filters-query";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@mtt/ui/vendor/shadcn/tabs";
import {
  RiAddLine,
  RiCodeSSlashLine,
  RiLock2Line,
  RiPulseLine,
  RiRouterLine,
  RiTimeLine,
  RiUserStarLine,
} from "@remixicon/react";
import { Link, notFound, useNavigate, useParams } from "@tanstack/react-router";
import { legacyCreateColumnHelper } from "@tanstack/react-table/legacy";
import { parseAsStringLiteral, useQueryState } from "nuqs";
import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { AccessLabel } from "@/components/access-label";
import { DeleteButton } from "@/components/delete-button";
import { FullScreenDialog } from "@/components/full-screen-dialog";
import { KpiSkeleton } from "@/components/kpi/kpi-skeleton";
import { ListFrame } from "@/components/list-frame";
import { LoadError } from "@/components/load-error";
import { PanelFrame } from "@/components/panel-frame";
import { RefreshedHint } from "@/components/refreshed-hint";
import { RelativeTime } from "@/components/relative-time";
import { SettingsButton } from "@/components/settings-button";
import { SkeletonBlock } from "@/components/skeleton-block";
import { SkeletonText } from "@/components/skeleton-text";
import { SmartFilterToolbar } from "@/components/smart-filter-toolbar";
import { StatusCopy } from "@/components/status-copy";
import { canArchiveDevice } from "@/features/archive/model";
import { useOwnerDirectory } from "@/features/auth/use-owner-directory";
import {
  byRadioState,
  deviceLastSeen,
  devicePosition,
  deviceTitle,
  isDeviceLive,
  RADIO_FILTERS,
  silentFirst,
} from "@/features/device/model";
import type { RadioFilter } from "@/features/device/model";
import { DeviceAllowedLabel } from "@/features/device/ui/allowed-label";
import { DeviceRowActions } from "@/features/device/ui/device-row-actions";
import { DeviceFirmwareCell } from "@/features/device/ui/firmware-cell";
import { DeviceKindLabel } from "@/features/device/ui/kind-label";
import { LiveLabel } from "@/features/device/ui/live-label";
import { DeviceRadioFilter } from "@/features/device/ui/radio-filter";
import { RegisterDeviceDialog } from "@/features/device/ui/register-device-dialog";
import { DeviceSettingsDialog } from "@/features/device/ui/settings-dialog";
import { useBulkAllow } from "@/features/device/use-bulk-allow";
import { useTelemetryVariantOptions } from "@/features/device/use-telemetry-variant-options";
import { MeshOverviewKpis } from "@/features/mesh-network/ui/mesh-overview-kpis";
import { StatsSection } from "@/features/mesh-network/ui/stats-section";
import { StatsTabSkeleton } from "@/features/mesh-network/ui/stats-tab-skeleton";
import {
  canEditMesh,
  MESH_PROBLEMS,
  meshAttention,
  meshStatus,
  meshTermsStanding,
  meshTitle,
} from "@/features/mesh/model";
import type { MeshProblem } from "@/features/mesh/model";
import { useMeshDevicesQuery, useMeshQuery } from "@/features/mesh/queries";
import { DeleteMeshDialog } from "@/features/mesh/ui/delete-mesh-dialog";
import { EditMeshDialog } from "@/features/mesh/ui/edit-mesh-dialog";
import { FleetMap } from "@/features/mesh/ui/fleet-map";
import { MeshAttentionPanel } from "@/features/mesh/ui/mesh-attention-panel";
import { MeshComposition } from "@/features/mesh/ui/mesh-composition";
import { MeshDeviceKpis } from "@/features/mesh/ui/mesh-device-kpis";
import { MeshKeyButton } from "@/features/mesh/ui/mesh-key-button";
import { MeshProtocolLabel } from "@/features/mesh/ui/mesh-protocol-label";
import { MeshProtocolNotice } from "@/features/mesh/ui/mesh-protocol-notice";
import { MeshSourceLabel } from "@/features/mesh/ui/mesh-source-label";
import { MeshStatusLabel } from "@/features/mesh/ui/mesh-status-label";
import { MeshTermsNotice } from "@/features/mesh/ui/mesh-terms-notice";
import { useMeshProblemLabels } from "@/features/mesh/use-mesh-problem-labels";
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

type DeviceRow = DeviceRead & { live: boolean };

const col = legacyCreateColumnHelper<DeviceRow>();

const MESH_TABS = ["overview", "devices", "traffic", "topology"] as const;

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
  const [mapRadio, setMapRadio] = useState<RadioFilter>("all");
  const live = useMemo(() => plotted.filter(({ device }) => isDeviceLive(device, now)), [plotted, now]);
  const mapCounts: Record<RadioFilter, number> = {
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
  const mapRadioLabels: Record<RadioFilter, string> = {
    all: formatMessage({ id: "page.meshes.detail.fleet.all", defaultMessage: "All" }),
    live: formatMessage({ id: "feature.device.silentBadge.live", defaultMessage: "Live" }),
    silent: formatMessage({ id: "feature.device.silentBadge.silent", defaultMessage: "Silent" }),
  };
  const mapFilter = (
    <Tabs
      value={shownRadio}
      onValueChange={(value) => {
        if ((RADIO_FILTERS as ReadonlyArray<string>).includes(value as string)) {
          setMapRadio(value as RadioFilter);
        }
      }}
    >
      <TabsList
        className="p-1 shadow-card"
        aria-label={formatMessage({ id: "page.meshes.detail.devices.columns.radio", defaultMessage: "Radio" })}
      >
        {RADIO_FILTERS.map((value) => (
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
  const problemLabels = useMeshProblemLabels();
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
        key: "problem",
        urlKey: "problem",
        label: formatMessage({ id: "page.overview.columns.problem", defaultMessage: "Problem" }),
        type: "multiselect",
        options: MESH_PROBLEMS.map((value) => ({ value, label: problemLabels[value] })),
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
    [variantOptions, problemLabels, formatMessage],
  );
  const filters = useSmartFilters({ specs });
  const attention = useMemo(() => devices.data && meshAttention(devices.data, now), [devices.data, now]);
  const problemsOf = useMemo(() => {
    const kinds = new Map<string, Array<MeshProblem>>();
    for (const kind of attention ? MESH_PROBLEMS : []) {
      for (const { uuid } of attention?.[kind] ?? []) {
        kinds.set(uuid, [...(kinds.get(uuid) ?? []), kind]);
      }
    }
    return kinds;
  }, [attention]);
  const ranked = useMemo<Array<DeviceRow>>(
    () => silentFirst(devices.data ?? [], now).map((device) => ({ ...device, live: isDeviceLive(device, now) })),
    [devices.data, now],
  );
  const [radio, setRadio] = useQueryState("radio", parseAsStringLiteral(RADIO_FILTERS).withDefault("all"));
  const byRadio = byRadioState(
    ranked.filter((device) =>
      matchesListQuery((field) => {
        switch (field) {
          case "label":
            return deviceTitle(device);
          case "is_gateway":
            return String(device.is_gateway);
          case "is_allowed":
            return String(device.is_allowed);
          case "problem":
            return problemsOf.get(device.uuid) ?? [];
          case "telemetry_variant":
            return device.telemetry_variant_ids;
          default:
            return undefined;
        }
      }, filters.queryString),
    ),
  );
  const shownDevices = byRadio[radio];
  const { onChange: setFilters } = filters;
  // The table mounts with its tab, so it is focused once that has opened.
  const focusDevices = useRef(false);
  const showInTable = useCallback(
    (problem: MeshProblem) => {
      void setRadio("all");
      setFilters(
        createFilterQuery([
          createFilterRule({ id: "url-problem", path: ["problem"], operator: "has_any_of", value: [problem] }),
        ]),
      );
      focusDevices.current = true;
      changeTab(MESH_TABS, tab, "devices", () => void setTab("devices"));
    },
    [setFilters, setRadio, setTab, tab],
  );
  useEffect(() => {
    const table = focusDevices.current ? document.getElementById("mesh-devices") : null;
    focusDevices.current = false;
    if (table) {
      table.scrollIntoView({ block: "start" });
      // A keyboard goes on from the list it asked for.
      table.tabIndex = -1;
      table.focus({ preventScroll: true });
    }
  }, [tab]);

  /** Loading or some. */
  const hasDevices = devices.isPending || !!devices.data?.length;
  const noDevices = (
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
  );

  // Allowed is the norm, so the column is there only when a device is blocked.
  const showAccess = ranked.some((row) => !row.is_allowed);
  const columns = useMemo(
    () => [
      col.accessor((row) => deviceTitle(row), {
        id: "device",
        header: formatMessage({ id: "page.meshes.detail.devices.columns.device", defaultMessage: "Device" }),
        size: 220,
        meta: { icon: RiRouterLine },
        cell: (info) => (
          <Link
            to={routes.device}
            params={{ deviceUuid: info.row.original.uuid }}
            className="oa-row-link rounded-full outline-hidden hover:underline hover:underline-offset-2 focus-visible:ring-2 focus-visible:ring-border-focus-ring"
          >
            {info.getValue()}
          </Link>
        ),
      }),
      col.accessor("is_gateway", {
        header: formatMessage({ id: "page.meshes.detail.devices.columns.role", defaultMessage: "Role" }),
        size: 130,
        meta: { icon: RiUserStarLine, card: false },
        cell: (info) => <DeviceKindLabel isGateway={info.getValue()} />,
      }),
      col.accessor("firmware_version", {
        header: formatMessage({ id: "page.meshes.detail.devices.columns.firmware", defaultMessage: "Firmware" }),
        size: 130,
        meta: { icon: RiCodeSSlashLine, card: false },
        cell: (info) => <DeviceFirmwareCell device={info.row.original} />,
      }),
      col.accessor("live", {
        header: formatMessage({ id: "page.meshes.detail.devices.columns.status", defaultMessage: "Status" }),
        size: 120,
        meta: { icon: RiPulseLine },
        cell: (info) => <LiveLabel live={info.getValue()} />,
      }),
      col.accessor(deviceLastSeen, {
        id: "last_seen",
        header: formatMessage({ id: "page.meshes.detail.devices.columns.lastSeen", defaultMessage: "Last seen" }),
        size: 150,
        meta: { icon: RiTimeLine },
        cell: (info) => (
          <span className="text-text-secondary">
            <RelativeTime iso={info.getValue()} />
          </span>
        ),
      }),
      ...(showAccess
        ? [
            col.accessor("is_allowed", {
              header: formatMessage({ id: "page.meshes.detail.devices.columns.access", defaultMessage: "Access" }),
              size: 130,
              meta: { icon: RiLock2Line },
              cell: (info) =>
                info.getValue() ? (
                  <span className="text-text-secondary">
                    {formatMessage({ id: "page.devices.list.filters.allowedTrue", defaultMessage: "Allowed" })}
                  </span>
                ) : (
                  <DeviceAllowedLabel allowed={false} />
                ),
            }),
          ]
        : []),
      col.display({
        id: "actions",
        enableSorting: false,
        header: () => (
          <span className="sr-only">
            {formatMessage({ id: "page.meshes.detail.devices.columns.actions", defaultMessage: "Actions" })}
          </span>
        ),
        size: 80,
        meta: { align: "end", pinned: true },
        cell: ({ row }) => (
          <DeviceRowActions
            device={row.original}
            canEdit={canEdit}
            canArchive={canArchiveDevice(row.original, me, mesh.data?.owner_id)}
            onSettings={() => setSettingsDevice(row.original)}
          />
        ),
      }),
    ],
    [formatMessage, canEdit, me, mesh.data?.owner_id, showAccess],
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
            {mesh.data ? <AccessLabel isPublic={Boolean(mesh.data.is_public)} /> : null}
          </div>
          {mesh.isPending ? (
            <p className="text-caption-1-regular">
              <SkeletonText className="w-80" />
            </p>
          ) : null}
          {mesh.data ? (
            <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-caption-1-regular text-text-secondary">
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
          <TabsTrigger value="overview" className="px-2 py-1.5 text-body-medium @md/page:px-4">
            {formatMessage({ id: "page.meshes.detail.tabs.overview", defaultMessage: "Overview" })}
          </TabsTrigger>
          <TabsTrigger value="devices" className="px-2 py-1.5 text-body-medium @md/page:px-4">
            {formatMessage({ id: "page.meshes.detail.tabs.devices", defaultMessage: "Devices" })}
          </TabsTrigger>
          <TabsTrigger value="traffic" className="px-2 py-1.5 text-body-medium @md/page:px-4">
            {formatMessage({ id: "page.meshes.detail.tabs.traffic", defaultMessage: "Traffic" })}
          </TabsTrigger>
          <TabsTrigger value="topology" className="px-2 py-1.5 text-body-medium @md/page:px-4">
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
          <LoadError query={devices}>
            {formatMessage({ id: "page.devices.list.inventory.error", defaultMessage: "Devices didn't load." })}
          </LoadError>
          {devices.data?.length === 0 ? noDevices : null}
          {hasDevices ? <MeshAttentionPanel attention={attention} onShow={showInTable} /> : null}
          <StatsSection
            title={formatMessage({ id: "page.meshes.detail.overview.last24h", defaultMessage: "Last 24 hours" })}
          >
            <MeshOverviewKpis meshId={meshId} devices={devices.data} now={now} />
          </StatsSection>
          {hasDevices ? (
            <PanelFrame
              title={<h2>{formatMessage({ id: "page.meshes.detail.fleet.title", defaultMessage: "Fleet" })}</h2>}
              action={
                plotted.length ? (
                  <FullScreenDialog
                    title={formatMessage({ id: "page.meshes.detail.fleet.title", defaultMessage: "Fleet" })}
                  >
                    <FleetMap key={shownRadio} points={mapPoints} controls={mapFilter} className="size-full" />
                  </FullScreenDialog>
                ) : undefined
              }
              flush={plotted.length > 0 || devices.isPending}
            >
              {plotted.length ? (
                // Remount on a filter change so the map fits the points it now shows.
                <FleetMap key={shownRadio} points={mapPoints} controls={mapFilter} className="h-112" />
              ) : devices.isPending ? (
                // Taller than the map by what the full screen button adds to the header.
                <SkeletonBlock className="h-116" />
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
        </TabsContent>
        <TabsContent data-page-tab value="devices" className="mt-6 flex flex-col gap-8">
          {hasDevices ? <MeshDeviceKpis devices={devices.data} attention={attention} now={now} /> : null}
          <ListFrame
            id="mesh-devices"
            heading="h2"
            title={formatMessage({ id: "page.meshes.detail.devices.title", defaultMessage: "Devices" })}
            toolbar={
              hasDevices ? (
                <>
                  <SmartFilterToolbar filters={filters} labels={filterLabels} operatorLabels={filterOperatorLabels} />
                  <DeviceRadioFilter
                    counts={
                      devices.data && {
                        all: byRadio.all.length,
                        live: byRadio.live.length,
                        silent: byRadio.silent.length,
                      }
                    }
                    value={radio}
                    onChange={(next) => void setRadio(next)}
                  />
                </>
              ) : undefined
            }
            description={
              devices.isPending ? (
                <SkeletonText className="w-56" />
              ) : devices.data?.length && (filters.active || radio !== "all") ? (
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
              ) : devices.data ? (
                formatMessage({
                  id: "page.meshes.detail.devices.none",
                  defaultMessage: "No devices registered on this mesh.",
                })
              ) : undefined
            }
          >
            <LoadError query={devices} className="px-5 py-4">
              {formatMessage({ id: "page.devices.list.inventory.error", defaultMessage: "Devices didn't load." })}
            </LoadError>
            {hasDevices ? (
              <DataTable
                id="mesh-devices"
                data={devices.data && shownDevices}
                columns={columns}
                getRowId={(row) => row.uuid}
                pageResetKey={`${radio}?${filters.queryString}`}
                selection={bulkAllow.selection}
                {...tableLabels}
                empty={formatMessage({
                  id: "page.meshes.detail.devices.noMatch",
                  defaultMessage: "No devices on this mesh match these filters.",
                })}
              />
            ) : null}
            {devices.data && devices.data.length === 0 ? <div className="p-4">{noDevices}</div> : null}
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
