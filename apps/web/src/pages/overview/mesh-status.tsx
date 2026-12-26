import { cx } from "@mtt/ui/utils/cx";
import { RiAlertFill, RiCheckboxCircleFill, RiErrorWarningFill } from "@remixicon/react";
import { Link } from "@tanstack/react-router";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { SkeletonBlock } from "@/components/skeleton-block";
import { ISSUE_TEXT, useIssueLabels } from "@/features/attention/issue-look";
import { isUrgent } from "@/features/attention/model";
import type { Fleet, Issue } from "@/features/attention/model";
import { isDeviceLive } from "@/features/device/model";
import { useMeshUptimeQuery } from "@/features/mesh-network/queries";
import { meshTitle } from "@/features/mesh/model";
import { routes } from "@/router";
import { DaysStrip } from "./days-strip";

const iconClass = "size-5 shrink-0";
const noteClass = "flex h-10 items-center text-body-regular text-text-secondary";

/** One mesh as a status page shows a service: its name, the last 90 days and how it is now. */
export function MeshStatus({ fleet, issues }: { fleet: Fleet; issues: Array<Issue> }): ReactElement {
  const { formatMessage } = useIntl();
  const labels = useIssueLabels();
  const { mesh, devices, now } = fleet;
  const uptime = useMeshUptimeQuery(mesh.id);
  // Blocked devices are silent on purpose, so they count on neither side.
  const allowed = devices?.filter((device) => device.is_allowed) ?? [];
  const urgent = issues.filter(isUrgent);
  // With every device blocked there is nothing working to speak of.
  const worst = urgent[0] ?? (allowed.length ? undefined : issues[0]);

  return (
    <article className="flex min-w-0 flex-col gap-2 border-e border-b border-separator-border px-5 py-4">
      <div className="flex items-center justify-between gap-3">
        <h3 className="flex min-w-0 text-body-medium text-text-primary">
          <Link
            to={routes.mesh}
            params={{ meshId: mesh.id }}
            className="truncate rounded-full outline-hidden hover:underline hover:underline-offset-2 focus-visible:ring-2 focus-visible:ring-border-focus-ring focus-visible:ring-inset"
          >
            {meshTitle(mesh)}
          </Link>
        </h3>
        {worst?.severity === 0 ? (
          <RiErrorWarningFill className={cx(iconClass, "text-accent-500")} aria-hidden />
        ) : worst?.severity === 1 ? (
          <RiAlertFill className={cx(iconClass, "text-status-orange-fill")} aria-hidden />
        ) : allowed.length ? (
          <RiCheckboxCircleFill className={cx(iconClass, "text-status-lime-fill")} aria-hidden />
        ) : null}
      </div>
      {uptime.isPending ? (
        <SkeletonBlock className="h-15" />
      ) : uptime.data?.days.length === 0 ? (
        <p className={noteClass}>
          {formatMessage({ id: "page.overview.noPackets", defaultMessage: "No packets in 90 days" })}
        </p>
      ) : uptime.data ? (
        <DaysStrip uptime={uptime.data} />
      ) : (
        <p className={noteClass}>
          {formatMessage({ id: "page.overview.uptimeError", defaultMessage: "The last 90 days didn't load" })}
        </p>
      )}
      <div className="mt-auto flex items-baseline justify-between gap-3 text-body-regular text-text-secondary">
        <p className="min-w-0">
          {worst ? (
            <>
              <span className={cx("text-body-medium", ISSUE_TEXT[worst.severity])}>{labels[worst.kind]}</span>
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
              defaultMessage: "No devices on this mesh yet.",
            })
          )}
        </p>
        {allowed.length ? (
          <p className="shrink-0 tabular-nums">
            {formatMessage(
              { id: "page.overview.live", defaultMessage: "{live, number} of {total, number} live" },
              { live: allowed.filter((device) => isDeviceLive(device, now)).length, total: allowed.length },
            )}
          </p>
        ) : null}
      </div>
    </article>
  );
}
