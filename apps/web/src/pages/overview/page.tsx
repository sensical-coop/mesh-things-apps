import { DataDeletionStatus } from "@mtt/domain/data-deletion/status";
import { cx } from "@mtt/ui/utils/cx";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { kpiPlateClass, kpiShellClass } from "@/components/kpi/kpi-shell";
import { KpiSkeleton } from "@/components/kpi/kpi-skeleton";
import { LoadError } from "@/components/load-error";
import { RefreshedHint } from "@/components/refreshed-hint";
import { SkeletonText } from "@/components/skeleton-text";
import { useMe } from "@/features/auth/use-me";
import { useDataDeletionsQuery } from "@/features/data-deletion/queries";
import { useExportsQuery } from "@/features/export/queries";
import { meshTitle } from "@/features/mesh/model";
import { useFleetsQueries, useMeshesQuery } from "@/features/mesh/queries";
import { useSourcesQuery } from "@/features/source/queries";
import { useTermsEnforced } from "@/features/terms/use-terms-enforced";
import { pageHeadingClass } from "@/lib/page-heading";
import { REFRESH_MS } from "@/lib/refresh";
import { FleetSummary } from "./fleet-summary";
import { HomeAlerts } from "./home-alerts";
import { homeIssues, isMeshIssue } from "./issues";
import type { HomeIssueKind } from "./issues";
import { MeshRow } from "./mesh-row";
import { NoMeshes } from "./no-meshes";

/** The console's home: how the caller's meshes are doing, the worst first, and what else needs them. */
export function OverviewPage(): ReactElement {
  const { formatMessage, formatList } = useIntl();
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
  const meshIssues = issues.filter(isMeshIssue);
  // Severity 2 is only worth knowing.
  const urgent = meshIssues.filter((issue) => issue.severity < 2);
  const unwell = new Set(urgent.map((issue) => issue.meshId)).size;
  const rows = fleets
    .map((fleet) => ({ fleet, issues: meshIssues.filter((issue) => issue.meshId === fleet.mesh.id) }))
    // Not by time: two meshes that fail together would swap places on every refresh.
    .sort(
      (a, b) =>
        (a.issues[0]?.severity ?? 3) - (b.issues[0]?.severity ?? 3) ||
        b.issues.length - a.issues.length ||
        meshTitle(a.fleet.mesh).localeCompare(meshTitle(b.fleet.mesh)),
    );
  const devicesOut = (kind: HomeIssueKind) =>
    urgent.filter((issue) => issue.kind === kind).reduce((total, issue) => total + issue.devices.length, 0);
  const dark = urgent.filter((issue) => issue.kind === "noneLive").length;
  const gatewaysDown = devicesOut("gatewaysDown");
  const wentQuiet = devicesOut("wentQuiet");
  const silence = formatList([
    ...(dark
      ? [
          formatMessage(
            {
              id: "page.overview.silence.meshes",
              defaultMessage: "{count, plural, one {# mesh with no device live} other {# meshes with no device live}}",
            },
            { count: dark },
          ),
        ]
      : []),
    ...(gatewaysDown
      ? [
          formatMessage(
            {
              id: "page.overview.silence.gateways",
              defaultMessage: "{count, plural, one {# gateway down} other {# gateways down}}",
            },
            { count: gatewaysDown },
          ),
        ]
      : []),
    ...(wentQuiet
      ? [
          formatMessage(
            {
              id: "page.overview.silence.nodes",
              defaultMessage: "{count, plural, one {# node gone quiet today} other {# nodes gone quiet today}}",
            },
            { count: wentQuiet },
          ),
        ]
      : []),
  ]);
  const home = formatMessage({ id: "console.nav.home", defaultMessage: "Home" });

  // Nothing to list the meshes of: they failed to load, or they are being asked for again after that.
  const meshesMissing = !meshes.data && meshes.errorUpdateCount > 0;

  return (
    <>
      <div className={pageHeadingClass}>
        {pending ? (
          <h1 className="min-w-0 text-title-1-semibold">
            <span className="sr-only">{home}</span>
            <SkeletonText className="w-80" />
          </h1>
        ) : (
          <div className="flex min-w-0 flex-col gap-1">
            <h1 className="text-title-1-semibold text-balance text-text-primary">
              {!own.length
                ? home
                : unwell
                  ? formatMessage(
                      {
                        id: "page.overview.unwell",
                        defaultMessage:
                          "{total, plural, one {<tone>Your mesh</tone> needs attention} other {{count, plural, one {<tone># of your {total, number} meshes</tone> needs attention} other {<tone># of your {total, number} meshes</tone> need attention}}}}",
                      },
                      {
                        count: unwell,
                        total: own.length,
                        tone: (chunks) => (
                          <span key="tone" className="text-accent-500">
                            {chunks}
                          </span>
                        ),
                      },
                    )
                  : formatMessage(
                      {
                        id: "page.overview.well",
                        defaultMessage:
                          "{total, plural, one {Your mesh is working well} other {Your # meshes are working well}}",
                      },
                      { total: own.length },
                    )}
            </h1>
            {silence ? <p className="text-body-regular text-text-secondary">{silence}</p> : null}
          </div>
        )}
        {/* The oldest of them: the page is only as fresh as that. */}
        {!pending && loaded.length ? (
          <div className="flex shrink-0 items-center @2xl/page:min-h-8.5">
            <RefreshedHint at={Math.min(...loaded.map((fleet) => fleet.now))} />
          </div>
        ) : null}
      </div>
      <div className="flex flex-col gap-8">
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
        {pending ? (
          <KpiSkeleton className="grid-cols-1" tiles={own.length || 3} />
        ) : (
          <>
            <HomeAlerts issues={issues.filter((issue) => !isMeshIssue(issue))} />
            {own.length ? (
              <>
                <section
                  aria-label={formatMessage({ id: "page.overview.meshes", defaultMessage: "Your meshes" })}
                  className={cx(kpiShellClass, kpiPlateClass, "oa-arrive divide-y divide-separator-border py-0")}
                >
                  {rows.map((row) => (
                    <MeshRow key={row.fleet.mesh.id} {...row} />
                  ))}
                </section>
                <FleetSummary fleets={fleets} />
              </>
            ) : meshesMissing ? null : (
              <NoMeshes />
            )}
          </>
        )}
      </div>
    </>
  );
}
