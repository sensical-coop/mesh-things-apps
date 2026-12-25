import { cx } from "@mtt/ui/utils/cx";
import { RiCheckboxCircleLine } from "@remixicon/react";
import { Link } from "@tanstack/react-router";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { kpiPlateClass, kpiShellClass } from "@/components/kpi/kpi-shell";
import { RelativeTime } from "@/components/relative-time";
import { Sparkline } from "@/components/series/sparkline";
import { SkeletonBlock } from "@/components/skeleton-block";
import { isDeviceLive } from "@/features/device/model";
import { receptionPoints } from "@/features/mesh-network/model";
import { useMeshStatsQuery } from "@/features/mesh-network/queries";
import { MESH_PROBLEMS, meshTitle } from "@/features/mesh/model";
import { parseWindowMs } from "@/lib/time";
import { routes } from "@/router";
import { hasTime, ISSUE_ICONS, ISSUE_TEXT, useIssueLabels } from "./issue-look";
import type { Fleet, HomeIssue, HomeIssueKind } from "./issues";

const rowClass = "flex min-h-8 items-center gap-2 text-body-medium";

/** The devices an issue is about, as the mesh page's Devices tab filters them by URL key. */
function deviceFilter(kind: HomeIssueKind): Record<string, string> {
  if (kind === "noneLive") {
    return { tab: "devices", radio: "silent" };
  }
  return (MESH_PROBLEMS as ReadonlyArray<string>).includes(kind)
    ? { tab: "devices", problem: `has_any_of:${kind}` }
    : {};
}

/** One mesh at a glance: how many devices are live, its last day of traffic and what is wrong with it. */
export function MeshCard({ fleet, issues }: { fleet: Fleet; issues: Array<HomeIssue> }): ReactElement {
  const { formatMessage, formatNumber } = useIntl();
  const labels = useIssueLabels();
  const { mesh, devices, now } = fleet;
  const stats = useMeshStatsQuery(mesh.id, "24h");
  // Blocked devices are silent on purpose, so they count on neither side.
  const allowed = devices?.filter((device) => device.is_allowed) ?? [];

  return (
    <article className={cx(kpiShellClass, kpiPlateClass, "gap-3")}>
      <h2 className="min-w-0 truncate text-body-medium text-text-primary">
        <Link
          to={routes.mesh}
          params={{ meshId: mesh.id }}
          className="rounded-full outline-hidden hover:underline hover:underline-offset-2 focus-visible:ring-2 focus-visible:ring-border-focus-ring focus-visible:ring-inset"
        >
          {meshTitle(mesh)}
        </Link>
      </h2>
      <div className="flex min-h-10 items-end justify-between gap-6">
        {allowed.length ? (
          <p className="shrink-0 text-body-regular text-text-secondary tabular-nums">
            {formatMessage(
              { id: "page.overview.live", defaultMessage: "<figure>{live, number}</figure> of {total, number} live" },
              {
                live: allowed.filter((device) => isDeviceLive(device, now)).length,
                total: allowed.length,
                figure: (chunks) => (
                  <span key="figure" className="text-title-1-semibold text-text-primary">
                    {chunks}
                  </span>
                ),
              },
            )}
          </p>
        ) : null}
        <div className="ms-auto w-1/2 min-w-0">
          {stats.isPending ? (
            <SkeletonBlock className="h-10" />
          ) : stats.data?.summary.packets === 0 ? (
            <p className="text-end text-caption-1-regular text-text-secondary">
              {formatMessage({ id: "page.overview.noPackets", defaultMessage: "No packets in 24 hours" })}
            </p>
          ) : stats.data ? (
            <Sparkline
              points={receptionPoints(stats.data.traffic, parseWindowMs(stats.data.window))}
              label={formatMessage({
                id: "page.meshes.detail.network.signal.value",
                defaultMessage: "Receptions",
              })}
              windowMs={parseWindowMs(stats.data.window)}
            />
          ) : null}
        </div>
      </div>
      {issues.length ? (
        <ul className="border-t border-separator-border pt-2">
          {issues.map((issue) => {
            const Icon = ISSUE_ICONS[issue.kind];
            return (
              <li key={issue.id}>
                <Link
                  to={routes.mesh}
                  params={{ meshId: mesh.id }}
                  search={deviceFilter(issue.kind)}
                  hash={issue.devices.length ? "mesh-devices" : undefined}
                  className={cx(
                    rowClass,
                    "-mx-2 rounded-lg px-2 outline-hidden hover:bg-background-secondary-hover focus-visible:ring-2 focus-visible:ring-border-focus-ring",
                    ISSUE_TEXT[issue.severity],
                  )}
                >
                  <Icon className="size-4 shrink-0" aria-hidden />
                  <span className="min-w-0 truncate">{labels[issue.kind]}</span>
                  {/* With none live it is all of them, as the figure above says. */}
                  {issue.devices.length && issue.kind !== "noneLive" ? (
                    <span className="font-normal tabular-nums">{formatNumber(issue.devices.length)}</span>
                  ) : null}
                  {hasTime(issue) ? (
                    <span className="ms-auto shrink-0 text-caption-1-regular text-text-secondary">
                      <RelativeTime iso={issue.at} />
                    </span>
                  ) : null}
                </Link>
              </li>
            );
          })}
        </ul>
      ) : (
        <div className="border-t border-separator-border pt-2">
          <p className={cx(rowClass, "text-text-secondary")}>
            {allowed.length ? (
              <>
                <RiCheckboxCircleLine className="size-4 shrink-0 text-status-lime-text" aria-hidden />
                {formatMessage({ id: "page.overview.allWell", defaultMessage: "All working" })}
              </>
            ) : (
              formatMessage({
                id: "page.meshes.detail.devices.empty",
                defaultMessage: "No devices on this mesh yet.",
              })
            )}
          </p>
        </div>
      )}
    </article>
  );
}
