import { cx } from "@mtt/ui/utils/cx";
import { TabsContent } from "@mtt/ui/vendor/beui/tabs";
import { RiDashboardLine, RiMap2Line } from "@remixicon/react";
import { parseAsStringLiteral, useQueryState } from "nuqs";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { KpiSkeleton } from "@/components/kpi/kpi-skeleton";
import { LoadError } from "@/components/load-error";
import { PageTabs } from "@/components/page-tabs";
import { RefreshedHint } from "@/components/refreshed-hint";
import { isMeshIssue } from "@/features/attention/model";
import { useAttention } from "@/features/attention/use-attention";
import { useMe } from "@/features/auth/use-me";
import { meshTitle } from "@/features/mesh/model";
import { FleetKpis } from "./fleet-kpis";
import { MeshStatus } from "./mesh-status";
import { MeshesMap } from "./meshes-map";
import { NoMeshes } from "./no-meshes";

const HOME_TABS = ["overview", "map"] as const;

/** The console's home: a status page of the caller's meshes, the worst first. */
export function OverviewPage(): ReactElement {
  const { formatMessage } = useIntl();
  const [tab, setTab] = useQueryState("tab", parseAsStringLiteral(HOME_TABS).withDefault("overview"));
  const { me } = useMe();
  const { own, fleets, issues, pending, meshes, devices } = useAttention(true);
  const meshIssues = issues.filter(isMeshIssue);
  const rows = fleets
    .map((fleet) => ({ fleet, issues: meshIssues.filter((issue) => issue.meshId === fleet.mesh.id) }))
    // Not by time: two meshes that fail together would swap places on every refresh.
    .sort(
      (a, b) =>
        (a.issues[0]?.severity ?? 3) - (b.issues[0]?.severity ?? 3) ||
        b.issues.length - a.issues.length ||
        meshTitle(a.fleet.mesh).localeCompare(meshTitle(b.fleet.mesh)),
    );
  const hour = new Date().getHours();
  // Four parts, as languages split them apart: at seven it is evening in English and still "tarde" in Spanish.
  const part = hour < 6 || hour >= 20 ? "night" : hour < 12 ? "morning" : hour < 18 ? "afternoon" : "evening";

  // Nothing to list the meshes of: they failed to load, or they are being asked for again after that.
  const meshesMissing = !meshes.data && meshes.errorUpdateCount > 0;

  return (
    <>
      <h1 className="mb-6 text-title-1-semibold wrap-anywhere text-text-primary">
        {formatMessage(
          {
            id: "page.overview.greeting",
            defaultMessage:
              "{part, select, morning {Good morning} afternoon {Good afternoon} other {Good evening}}, {name}",
          },
          { part, name: me?.name || me?.email },
        )}
      </h1>
      <div className="flex flex-col gap-8">
        <LoadError query={meshes}>
          {formatMessage({ id: "page.overview.error", defaultMessage: "Your meshes didn't load." })}
        </LoadError>
        <LoadError query={devices}>
          {formatMessage({ id: "feature.attention.devicesError", defaultMessage: "Your devices didn't load." })}
        </LoadError>
        {pending ? (
          <>
            <KpiSkeleton className="@min-[22rem]/page:grid-cols-2 @min-[57rem]/page:grid-cols-4" />
            <KpiSkeleton className="grid-cols-1" tiles={own.length || 3} />
          </>
        ) : (
          <>
            {own.length ? (
              <PageTabs
                value={tab}
                onChange={(next) => void setTab(next)}
                tabs={[
                  {
                    value: "overview",
                    icon: RiDashboardLine,
                    label: formatMessage({ id: "page.meshes.detail.tabs.overview", defaultMessage: "Overview" }),
                  },
                  {
                    value: "map",
                    icon: RiMap2Line,
                    label: formatMessage({ id: "page.overview.tabs.map", defaultMessage: "Map" }),
                  },
                ]}
              >
                <TabsContent data-page-tab value="overview" className="mt-6 flex flex-col gap-8">
                  {devices.isError ? null : <FleetKpis fleets={fleets} />}
                  <section aria-labelledby="home-meshes" className="flex flex-col gap-3">
                    <div className="flex flex-wrap items-baseline justify-between gap-x-4">
                      <h2 id="home-meshes" className="text-title-3-semibold text-text-primary">
                        {formatMessage({ id: "page.overview.meshes", defaultMessage: "Your meshes" })}
                      </h2>
                      {devices.isError ? null : <RefreshedHint at={fleets[0]!.now} />}
                    </div>
                    <div className="oa-arrive overflow-hidden rounded-xl border border-separator-border bg-background-primary-default">
                      {/* The cells draw the lines between them; the outer ones fall outside the card. */}
                      <div className={cx("-me-px -mb-px grid", rows.length > 1 && "@3xl/page:grid-cols-2")}>
                        {rows.map((row) => (
                          <MeshStatus key={row.fleet.mesh.id} {...row} />
                        ))}
                      </div>
                    </div>
                  </section>
                </TabsContent>
                <TabsContent data-page-tab value="map" className="mt-6">
                  {devices.isError ? null : <MeshesMap fleets={fleets} />}
                </TabsContent>
              </PageTabs>
            ) : meshesMissing ? null : (
              <NoMeshes />
            )}
          </>
        )}
      </div>
    </>
  );
}
