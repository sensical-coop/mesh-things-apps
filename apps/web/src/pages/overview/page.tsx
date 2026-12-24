import type { Mesh } from "@mtt/contracts";
import { DataDeletionStatus } from "@mtt/domain/data-deletion/status";
import { ExportFormat } from "@mtt/domain/export/status";
import { DataTable } from "@mtt/ui/components/data-table";
import { RiAlertLine, RiBroadcastLine, RiMapPinLine, RiNodeTree, RiRouterLine, RiTimeLine } from "@remixicon/react";
import { Link } from "@tanstack/react-router";
import { legacyCreateColumnHelper } from "@tanstack/react-table/legacy";
import { useMemo } from "react";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { ListFrame } from "@/components/list-frame";
import { LoadError } from "@/components/load-error";
import { RefreshedHint } from "@/components/refreshed-hint";
import { RelativeTime } from "@/components/relative-time";
import { RouterButtonLink } from "@/components/router-button-link";
import { StateLabel } from "@/components/state-label";
import { StatusCopy } from "@/components/status-copy";
import { useMe } from "@/features/auth/use-me";
import { useDataDeletionsQuery } from "@/features/data-deletion/queries";
import { deviceTitle, isDeviceLive } from "@/features/device/model";
import { useExportsQuery } from "@/features/export/queries";
import { meshTitle } from "@/features/mesh/model";
import { useFleetsQueries, useMeshesQuery } from "@/features/mesh/queries";
import { useSourcesQuery } from "@/features/source/queries";
import { useTermsEnforced } from "@/features/terms/use-terms-enforced";
import { useDataTableLabels } from "@/hooks/use-data-table-labels";
import { pageActionClass, pageHeadingClass } from "@/lib/page-heading";
import { REFRESH_MS } from "@/lib/refresh";
import { routes } from "@/router";
import { homeIssues } from "./issues";
import type { HomeIssue, HomeIssueKind } from "./issues";

type MeshRow = { mesh: Mesh; live: number | null; total: number };

const issueCol = legacyCreateColumnHelper<HomeIssue>();
const meshCol = legacyCreateColumnHelper<MeshRow>();

const TONES = ["error", "warning", undefined] as const;
const DEVICES_NAMED = 2;
const linkClass =
  "oa-row-link rounded-full outline-hidden hover:underline hover:underline-offset-2 focus-visible:ring-2 focus-visible:ring-border-focus-ring";

/** The devices an issue is about, as the mesh page's table filters them by URL key. */
const DEVICE_FILTERS: Partial<Record<HomeIssueKind, Record<string, string>>> = {
  noneLive: { radio: "is:silent" },
  gatewaysDown: { is_gateway: "is:true", radio: "is:silent" },
  wentQuiet: { is_gateway: "is:false", radio: "is:silent" },
  mismatched: { protocol_mismatch: "is:true" },
  blocked: { is_allowed: "is:false" },
};

/** Where the issue is dealt with. */
function IssueLink({ issue, children }: { issue: HomeIssue; children: string }): ReactElement {
  switch (issue.kind) {
    case "sourceDisconnected":
    case "sourcePaused":
      return (
        <Link to={routes.sources} className={linkClass}>
          {children}
        </Link>
      );
    case "deletionSoon":
    case "deletionOverdue":
      return (
        <Link to={routes.dataDeletions} className={linkClass}>
          {children}
        </Link>
      );
    case "exportFailed":
      return issue.format === ExportFormat.Parquet ? (
        <Link to={routes.archive} search={{ mesh: issue.meshId }} className={linkClass}>
          {children}
        </Link>
      ) : (
        <Link to={routes.csvDownloads} className={linkClass}>
          {children}
        </Link>
      );
    default:
      return (
        <Link
          to={routes.mesh}
          params={{ meshId: issue.meshId ?? "" }}
          search={DEVICE_FILTERS[issue.kind] ?? {}}
          hash={issue.devices.length ? "mesh-devices" : undefined}
          className={linkClass}
        >
          {children}
        </Link>
      );
  }
}

/** The console's home: what is wrong across the caller's meshes, sources and downloads, the worst first. */
export function OverviewPage(): ReactElement {
  const { formatMessage } = useIntl();
  const tableLabels = useDataTableLabels();
  const { me, isOperator, isSuperuser } = useMe();
  const meshes = useMeshesQuery();
  const own = me ? (meshes.data ?? []).filter((mesh) => mesh.owner_id === me.id) : [];
  const queries = useFleetsQueries(own.map((mesh) => mesh.id));
  const sources = useSourcesQuery(isOperator, REFRESH_MS);
  const deletions = useDataDeletionsQuery({ status: DataDeletionStatus.Pending }, isSuperuser);
  const exports = useExportsQuery();
  const termsEnforced = useTermsEnforced() === true;
  // All at once, so a slow mesh doesn't reorder the page under the reader. One that failed is not waited for again.
  const pending =
    !me ||
    [meshes, exports, ...queries, ...(isOperator ? [sources] : []), ...(isSuperuser ? [deletions] : [])].some(
      (query) => query.isPending && query.errorUpdateCount === 0,
    );
  const fleets = own.map((mesh, index) => ({
    mesh,
    devices: queries[index]!.data,
    now: queries[index]!.dataUpdatedAt,
  }));
  const loaded = fleets.filter((fleet) => fleet.devices);
  const issues = homeIssues({
    fleets,
    meshes: meshes.data ?? [],
    sources: (sources.data ?? []).filter((source) => source.created_by_id === me?.id),
    deletions: deletions.data ?? [],
    exports: exports.data ?? [],
    termsEnforced,
    now: Date.now(),
  });
  // Without one of the answers the page can't say that all is well.
  const complete = !sources.isError && !deletions.isError && !exports.isError;
  const meshRows = fleets
    .map(({ mesh, devices, now }) => {
      // Blocked devices are silent on purpose, so they count on neither side.
      const allowed = devices?.filter((device) => device.is_allowed);
      return {
        mesh,
        live: allowed?.filter((device) => isDeviceLive(device, now)).length ?? null,
        total: allowed?.length ?? 0,
      };
    })
    .sort((a, b) => meshTitle(a.mesh).localeCompare(meshTitle(b.mesh)));

  const kindLabels = useMemo<Record<HomeIssueKind, string>>(
    () => ({
      noneLive: formatMessage({ id: "page.overview.issue.noneLive", defaultMessage: "No device live" }),
      gatewaysDown: formatMessage({
        id: "page.meshes.detail.attention.gatewaysDown",
        defaultMessage: "Gateways down",
      }),
      wentQuiet: formatMessage({
        id: "page.meshes.detail.attention.wentQuiet",
        defaultMessage: "Went quiet today",
      }),
      mismatched: formatMessage({
        id: "page.meshes.detail.attention.mismatched",
        defaultMessage: "Other protocol",
      }),
      offPreset: formatMessage({
        id: "page.meshes.detail.attention.offPreset",
        defaultMessage: "Other modem preset",
      }),
      blocked: formatMessage({ id: "page.meshes.detail.attention.blocked", defaultMessage: "Blocked" }),
      devicesFailed: formatMessage({
        id: "page.overview.issue.devicesFailed",
        defaultMessage: "Its devices didn't load",
      }),
      sourceDisconnected: formatMessage({
        id: "feature.mesh.status.sourceDisconnected",
        defaultMessage: "Source disconnected",
      }),
      sourcePaused: formatMessage({ id: "feature.mesh.status.sourcePaused", defaultMessage: "Source paused" }),
      scheduledForDeletion: formatMessage({
        id: "feature.mesh.status.scheduledForDeletion",
        defaultMessage: "Scheduled for deletion",
      }),
      deletionSoon: formatMessage({
        id: "page.overview.issue.deletionSoon",
        defaultMessage: "Readings deleted soon",
      }),
      deletionOverdue: formatMessage({
        id: "page.overview.issue.deletionOverdue",
        defaultMessage: "Deletion overdue",
      }),
      exportFailed: formatMessage({ id: "page.overview.issue.exportFailed", defaultMessage: "Download failed" }),
    }),
    [formatMessage],
  );

  const issueColumns = useMemo(
    () => [
      issueCol.accessor((row) => kindLabels[row.kind], {
        id: "problem",
        header: formatMessage({ id: "page.overview.columns.problem", defaultMessage: "Problem" }),
        size: 230,
        meta: { icon: RiAlertLine },
        cell: ({ row: { original } }) => (
          <StateLabel tone={TONES[original.severity]}>
            <IssueLink issue={original}>{kindLabels[original.kind]}</IssueLink>
          </StateLabel>
        ),
      }),
      issueCol.accessor("where", {
        header: formatMessage({ id: "page.overview.columns.where", defaultMessage: "Where" }),
        size: 220,
        meta: { icon: RiMapPinLine },
        cell: (info) => <span className="text-text-secondary">{info.getValue()}</span>,
      }),
      issueCol.accessor("at", {
        header: formatMessage({ id: "page.overview.columns.when", defaultMessage: "When" }),
        size: 150,
        meta: { icon: RiTimeLine },
        cell: ({ row: { original } }) =>
          original.at || original.kind === "noneLive" || original.kind === "gatewaysDown" ? (
            <span className="text-text-secondary">
              <RelativeTime iso={original.at} />
            </span>
          ) : null,
      }),
      issueCol.accessor((row) => row.devices.length || null, {
        id: "devices",
        header: formatMessage({ id: "page.overview.columns.devices", defaultMessage: "Devices" }),
        size: 260,
        meta: { icon: RiRouterLine },
        cell: ({ row: { original } }) =>
          original.devices.length ? (
            <span className="block truncate text-text-secondary">
              {original.devices.slice(0, DEVICES_NAMED).map((device, index) => (
                <span key={device.uuid}>
                  {index > 0 ? ", " : null}
                  <Link
                    to={routes.device}
                    params={{ deviceUuid: device.uuid }}
                    className="rounded-full outline-hidden hover:underline hover:underline-offset-2 focus-visible:ring-2 focus-visible:ring-border-focus-ring"
                  >
                    {deviceTitle(device)}
                  </Link>
                </span>
              ))}
              {original.devices.length > DEVICES_NAMED
                ? ` ${formatMessage(
                    { id: "page.meshes.detail.attention.more", defaultMessage: "and {count, number} more" },
                    { count: original.devices.length - DEVICES_NAMED },
                  )}`
                : null}
            </span>
          ) : null,
      }),
    ],
    [formatMessage, kindLabels],
  );

  const meshColumns = useMemo(
    () => [
      meshCol.accessor((row) => meshTitle(row.mesh), {
        id: "mesh",
        header: formatMessage({ id: "page.meshes.list.columns.mesh", defaultMessage: "Mesh" }),
        size: 230,
        meta: { icon: RiNodeTree },
        cell: (info) => (
          <Link to={routes.mesh} params={{ meshId: info.row.original.mesh.id }} className={linkClass}>
            {info.getValue()}
          </Link>
        ),
      }),
      meshCol.accessor("live", {
        header: formatMessage({ id: "page.overview.columns.devices", defaultMessage: "Devices" }),
        size: 160,
        meta: { icon: RiBroadcastLine },
        cell: ({ row: { original } }) =>
          original.live === null || !original.total ? null : (
            <span className="text-text-secondary">
              {formatMessage(
                { id: "page.overview.live", defaultMessage: "{live, number} of {total, number} live" },
                { live: original.live, total: original.total },
              )}
            </span>
          ),
      }),
    ],
    [formatMessage],
  );

  // Nothing to list the meshes of: they failed to load, or they are being asked for again after that.
  const meshesMissing = !meshes.data && meshes.errorUpdateCount > 0;

  return (
    <>
      <div className={pageHeadingClass}>
        <h1 className="min-w-0 text-title-2-semibold text-text-primary">
          {formatMessage({ id: "console.nav.home", defaultMessage: "Home" })}
        </h1>
        {/* The oldest of them: the page is only as fresh as that. */}
        {!pending && loaded.length ? (
          <div className={pageActionClass}>
            <RefreshedHint at={Math.min(...loaded.map((fleet) => fleet.now))} />
          </div>
        ) : null}
      </div>
      <div className="flex flex-col gap-6">
        <div className="flex flex-col gap-3 empty:hidden">
          <LoadError query={meshes}>
            {formatMessage({ id: "page.overview.error", defaultMessage: "Your meshes didn't load." })}
          </LoadError>
          <LoadError query={sources}>
            {formatMessage({ id: "page.sources.list.panel.error", defaultMessage: "Sources didn't load." })}
          </LoadError>
          <LoadError query={deletions}>
            {formatMessage({ id: "page.dataDeletions.panel.error", defaultMessage: "Deletions didn't load." })}
          </LoadError>
          <LoadError query={exports}>
            {formatMessage({ id: "page.csvDownloads.list.error", defaultMessage: "Your downloads didn't load." })}
          </LoadError>
        </div>
        {pending || own.length || issues.length ? (
          <ListFrame
            heading="h2"
            title={formatMessage({ id: "page.meshes.detail.attention.title", defaultMessage: "Needs attention" })}
          >
            <DataTable
              id="home-issues"
              {...tableLabels}
              data={pending ? undefined : issues}
              columns={issueColumns}
              getRowId={(row) => row.id}
              // Refreshes itself: keep the reader's page.
              pageResetKey=""
              empty={
                complete
                  ? formatMessage({
                      id: "page.overview.allWell",
                      defaultMessage: "Nothing needs your attention.",
                    })
                  : formatMessage({
                      id: "page.overview.partlyLoaded",
                      defaultMessage: "Nothing wrong in what did load.",
                    })
              }
            />
          </ListFrame>
        ) : null}
        {pending || own.length ? (
          <ListFrame heading="h2" title={formatMessage({ id: "page.overview.meshes", defaultMessage: "Your meshes" })}>
            <DataTable
              id="home-meshes"
              {...tableLabels}
              data={pending ? undefined : meshRows}
              columns={meshColumns}
              getRowId={(row) => row.mesh.id}
              pageResetKey=""
            />
          </ListFrame>
        ) : meshesMissing ? null : (
          <div className="flex flex-col items-start gap-4">
            <StatusCopy>
              {formatMessage({
                id: "page.overview.none",
                defaultMessage: "You have no meshes yet. Create one, or open a public one, from the list of meshes.",
              })}
            </StatusCopy>
            <RouterButtonLink to={routes.meshes} size="small">
              {formatMessage({ id: "page.overview.toMeshes", defaultMessage: "Go to meshes" })}
            </RouterButtonLink>
          </div>
        )}
      </div>
    </>
  );
}
