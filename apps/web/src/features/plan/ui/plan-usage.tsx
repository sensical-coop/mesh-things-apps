import type { OwnerPlan } from "@mtt/contracts";
import { cx } from "@mtt/ui/utils";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { PLAN_LIMITS, isOverLimit, lastRefusedAt } from "../model";
import { PLAN_LIMIT_LABELS } from "./plan-limit-labels";

/** What the account uses of each limit. A full limit is normal on a small plan: it is marked once it refuses something. */
export function PlanUsage({ plan }: { plan: Pick<OwnerPlan, "limits" | "usage" | "limit_hits"> }): ReactElement {
  const { formatMessage, formatNumber, formatDate } = useIntl();

  return (
    <div className="@container">
      <dl className="grid grid-cols-2 gap-x-6 gap-y-5 @2xl:grid-cols-4">
        {PLAN_LIMITS.map((kind) => {
          const used = plan.usage[kind];
          const limit = plan.limits[kind];
          const over = isOverLimit(plan, kind);
          const none = limit === 0 && !over;
          const refusedAt = over ? undefined : lastRefusedAt(plan, kind);
          return (
            <div key={kind} className="flex min-w-0 flex-col">
              <dt className="text-caption-1-regular text-text-secondary">{formatMessage(PLAN_LIMIT_LABELS[kind])}</dt>
              <dd className="flex flex-col gap-2">
                <span
                  className={cx("text-title-3-medium tabular-nums", none ? "text-text-secondary" : "text-text-primary")}
                >
                  {none
                    ? formatMessage({ id: "feature.plan.panel.notIncluded", defaultMessage: "Not included" })
                    : limit === null
                      ? formatMessage(
                          { id: "feature.plan.panel.usageUnlimited", defaultMessage: "{used}, no limit" },
                          { used: formatNumber(used) },
                        )
                      : formatMessage(
                          { id: "feature.plan.panel.usage", defaultMessage: "{used} of {limit}" },
                          { used: formatNumber(used), limit: formatNumber(limit) },
                        )}
                </span>
                {/* The figures above say the same, so the bar is only for the eye. */}
                {limit === null || none ? null : (
                  <span aria-hidden className="h-1.5 overflow-hidden rounded-full bg-background-tertiary-default">
                    <span
                      className={cx(
                        "block h-full w-(--fill) rounded-full",
                        over ? "bg-status-orange-fill" : "bg-foreground-icon-primary",
                      )}
                      style={{ "--fill": over ? "100%" : `${(used / limit) * 100}%` }}
                    />
                  </span>
                )}
                {limit !== null && over ? (
                  <span className="text-caption-1-medium text-status-orange-text">
                    {formatMessage(
                      { id: "feature.plan.panel.over", defaultMessage: "{count} over the limit" },
                      { count: formatNumber(used - limit) },
                    )}
                  </span>
                ) : null}
                {refusedAt ? (
                  <span className="text-caption-1-medium text-status-orange-text">
                    {formatMessage(
                      { id: "feature.plan.panel.lastRefused", defaultMessage: "Full. Last refused one on {date}" },
                      { date: formatDate(refusedAt, { day: "numeric", month: "short" }) },
                    )}
                  </span>
                ) : null}
              </dd>
            </div>
          );
        })}
      </dl>
    </div>
  );
}
