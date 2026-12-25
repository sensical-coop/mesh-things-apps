import { cx } from "@mtt/ui/utils/cx";
import { RiCheckboxCircleLine } from "@remixicon/react";
import { Link } from "@tanstack/react-router";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { RelativeTime } from "@/components/relative-time";
import { SkeletonBlock } from "@/components/skeleton-block";
import { deviceTitle, isDeviceLive } from "@/features/device/model";
import { heardHours } from "@/features/mesh-network/model";
import { useMeshStatsQuery } from "@/features/mesh-network/queries";
import { MESH_PROBLEMS, meshTitle } from "@/features/mesh/model";
import { routes } from "@/router";
import { HoursStrip } from "./hours-strip";
import { hasTime, ISSUE_ICONS, ISSUE_TEXT, useIssueLabels } from "./issue-look";
import type { Fleet, HomeIssue, HomeIssueKind } from "./issues";

const lineClass = "flex min-h-8 items-center gap-2 text-body-medium";
const linkClass =
  "-mx-2 rounded-lg px-2 outline-hidden hover:bg-background-secondary-hover focus-visible:ring-2 focus-visible:ring-border-focus-ring";
const NAMED_DEVICES = 2;
const MAX_ISSUES = 3;

/** The devices an issue is about, as the mesh page's Devices tab filters them by URL key. */
function deviceFilter(kind: HomeIssueKind): Record<string, string> {
  if (kind === "noneLive") {
    return { tab: "devices", radio: "silent" };
  }
  return (MESH_PROBLEMS as ReadonlyArray<string>).includes(kind)
    ? { tab: "devices", problem: `has_any_of:${kind}` }
    : {};
}

/** One mesh on a line: how many devices are live, whether it was heard over the last day and what is wrong with it. */
export function MeshRow({ fleet, issues }: { fleet: Fleet; issues: Array<HomeIssue> }): ReactElement {
  const { formatMessage, formatList } = useIntl();
  const labels = useIssueLabels();
  const { mesh, devices, now } = fleet;
  const stats = useMeshStatsQuery(mesh.id, "24h");
  // Blocked devices are silent on purpose, so they count on neither side.
  const allowed = devices?.filter((device) => device.is_allowed) ?? [];
  // The line that says how many more there are could hold the last of them.
  const shown = issues.length > MAX_ISSUES ? issues.slice(0, MAX_ISSUES - 1) : issues;
  const names = (on: HomeIssue["devices"]) =>
    formatList([
      ...on.slice(0, NAMED_DEVICES).map(deviceTitle),
      ...(on.length > NAMED_DEVICES
        ? [
            formatMessage(
              { id: "page.overview.moreDevices", defaultMessage: "{count, number} more" },
              { count: on.length - NAMED_DEVICES },
            ),
          ]
        : []),
    ]);

  return (
    <article className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-x-8 gap-y-3 py-4 @4xl/page:grid-cols-[minmax(0,1fr)_8rem_14rem_minmax(0,2fr)]">
      <h2 className="flex min-h-8 min-w-0 items-center text-body-medium text-text-primary">
        <Link
          to={routes.mesh}
          params={{ meshId: mesh.id }}
          className="truncate rounded-full outline-hidden hover:underline hover:underline-offset-2 focus-visible:ring-2 focus-visible:ring-border-focus-ring focus-visible:ring-inset"
        >
          {meshTitle(mesh)}
        </Link>
      </h2>
      <div className="flex min-h-8 items-center">
        {allowed.length ? (
          <p className="text-body-regular text-text-secondary tabular-nums">
            {formatMessage(
              { id: "page.overview.live", defaultMessage: "<figure>{live, number}</figure> of {total, number} live" },
              {
                live: allowed.filter((device) => isDeviceLive(device, now)).length,
                total: allowed.length,
                figure: (chunks) => (
                  <span key="figure" className="text-body-medium text-text-primary">
                    {chunks}
                  </span>
                ),
              },
            )}
          </p>
        ) : null}
      </div>
      <div className="col-span-full max-w-80 pt-1 @4xl/page:col-span-1">
        {stats.isPending ? (
          <SkeletonBlock className="h-6" />
        ) : stats.data?.summary.packets === 0 ? (
          <p className="text-body-regular text-text-secondary">
            {formatMessage({ id: "page.overview.noPackets", defaultMessage: "No packets in 24 hours" })}
          </p>
        ) : stats.data ? (
          <HoursStrip hours={heardHours(stats.data, mesh.created_at)} />
        ) : null}
      </div>
      {issues.length ? (
        <ul className="col-span-full min-w-0 @4xl/page:col-span-1">
          {shown.map((issue) => {
            const Icon = ISSUE_ICONS[issue.kind];
            return (
              <li key={issue.id}>
                <Link
                  to={routes.mesh}
                  params={{ meshId: mesh.id }}
                  search={deviceFilter(issue.kind)}
                  hash={issue.devices.length ? "mesh-devices" : undefined}
                  className={cx(lineClass, linkClass, ISSUE_TEXT[issue.severity])}
                >
                  <Icon className="size-4 shrink-0" aria-hidden />
                  <span className="shrink-0">{labels[issue.kind]}</span>
                  {/* With none live it is all of them, as the figure says. */}
                  {issue.devices.length && issue.kind !== "noneLive" ? (
                    <span className="min-w-0 truncate font-normal text-text-primary">{names(issue.devices)}</span>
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
          {shown.length < issues.length ? (
            <li>
              <Link
                to={routes.mesh}
                params={{ meshId: mesh.id }}
                className={cx(lineClass, linkClass, "font-normal text-text-secondary")}
              >
                <span>
                  {formatMessage(
                    {
                      id: "page.overview.moreIssues",
                      defaultMessage: "{count, plural, one {# more problem} other {# more problems}}",
                    },
                    { count: issues.length - shown.length },
                  )}
                </span>
              </Link>
            </li>
          ) : null}
        </ul>
      ) : (
        <p className={cx(lineClass, "col-span-full text-text-secondary @4xl/page:col-span-1")}>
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
      )}
    </article>
  );
}
