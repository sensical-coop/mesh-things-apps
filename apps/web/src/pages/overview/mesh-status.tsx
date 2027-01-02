import { cx } from "@mtt/ui/utils";
import { Link } from "@tanstack/react-router";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { SkeletonBlock } from "@/components/skeleton-block";
import { ISSUE_KINDS, OK_MARK, SEVERITY_LOOK } from "@/features/attention/issue-look";
import { isUrgent } from "@/features/attention/model";
import type { Fleet, Issue } from "@/features/attention/model";
import { deviceState } from "@/features/device/model";
import { useMeshUptimeQuery } from "@/features/mesh-network/queries";
import { meshTitle } from "@/features/mesh/model";
import { inlineLinkClass } from "@/lib/link-class";
import { routes } from "@/router";
import { DaysStrip, UPTIME_DAYS } from "./days-strip";

const iconClass = "size-5 shrink-0";
const noteClass = "flex h-10 items-center text-body-regular text-text-secondary";

export function MeshStatus({ fleet, issues }: { fleet: Fleet; issues: Array<Issue> }): ReactElement {
  const { formatMessage } = useIntl();
  const { mesh, devices, now } = fleet;
  const uptime = useMeshUptimeQuery(mesh.id);
  const allowed = devices?.filter((device) => deviceState(device, now) !== "blocked") ?? [];
  const urgent = issues.filter(isUrgent);
  // With every device blocked there is nothing working to speak of.
  const worst = urgent[0] ?? (allowed.length ? undefined : issues[0]);
  const mark = worst ? SEVERITY_LOOK[worst.severity].mark : allowed.length ? OK_MARK : null;

  return (
    <article className="flex min-w-0 flex-col gap-2 border-e border-b border-separator-border px-5 py-4">
      <div className="flex items-center justify-between gap-3">
        <h3 className="flex min-w-0 text-body-medium text-text-primary">
          <Link
            to={routes.mesh}
            params={{ meshId: mesh.id }}
            className={cx("truncate", inlineLinkClass, "focus-visible:ring-inset")}
          >
            {meshTitle(mesh)}
          </Link>
        </h3>
        {mark ? <mark.icon className={cx(iconClass, mark.className)} aria-hidden /> : null}
      </div>
      {uptime.isPending ? (
        <SkeletonBlock className="h-15" />
      ) : uptime.data?.days.length === 0 ? (
        <p className={noteClass}>
          {formatMessage(
            { id: "page.overview.noPackets", defaultMessage: "No packets in {days} days" },
            { days: UPTIME_DAYS },
          )}
        </p>
      ) : uptime.data ? (
        <DaysStrip uptime={uptime.data} />
      ) : (
        <p className={noteClass}>
          {formatMessage(
            { id: "page.overview.uptimeError", defaultMessage: "We couldn't load the last {days} days" },
            { days: UPTIME_DAYS },
          )}
        </p>
      )}
      <div className="mt-auto flex items-baseline justify-between gap-3 text-body-regular text-text-secondary">
        <p className="min-w-0">
          {worst ? (
            <>
              <span className={cx("text-body-medium", SEVERITY_LOOK[worst.severity].text)}>
                {formatMessage(ISSUE_KINDS[worst.kind].label)}
              </span>
              {urgent.length > 1
                ? ` ${formatMessage(
                    { id: "page.overview.andMore", defaultMessage: "and {count, number} more" },
                    { count: urgent.length - 1 },
                  )}`
                : null}
            </>
          ) : !devices ? null : allowed.length ? (
            formatMessage({ id: "page.overview.allWell", defaultMessage: "All working" })
          ) : (
            formatMessage({
              id: "page.meshes.detail.devices.empty",
              defaultMessage: "There are no devices on this mesh yet.",
            })
          )}
        </p>
        {allowed.length ? (
          <p className="shrink-0 tabular-nums">
            {formatMessage(
              { id: "page.overview.live", defaultMessage: "{live, number} of {total, number} live" },
              { live: allowed.filter((device) => deviceState(device, now) === "live").length, total: allowed.length },
            )}
          </p>
        ) : null}
      </div>
    </article>
  );
}
