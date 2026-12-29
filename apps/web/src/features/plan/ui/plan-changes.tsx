import type { OwnerPlan, Plan } from "@mtt/contracts";
import { cx } from "@mtt/ui/utils";
import { RiArrowRightLine } from "@remixicon/react";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { StatusCopy } from "@/components/status-copy";
import { PLAN_LIMITS, fallsShort } from "../model";
import { PLAN_LIMIT_LABELS } from "./plan-limit-labels";

/** Each limit that would change on another plan, from what it is now, and whether it would leave the account over it. */
export function PlanChanges({ plan, current }: { plan: Plan; current: OwnerPlan }): ReactElement | null {
  const { formatMessage, formatNumber } = useIntl();
  const changes = PLAN_LIMITS.map((kind) => ({
    kind,
    from: current.limits[kind],
    to: plan[`max_${kind}`] ?? null,
    short: fallsShort(plan, current.usage, kind),
  })).filter(({ from, to }) => from !== to);

  function amount(limit: number | null): string {
    return limit === null
      ? formatMessage({ id: "feature.plan.request.unlimited", defaultMessage: "Unlimited" })
      : formatNumber(limit);
  }

  if (changes.length === 0) {
    return null;
  }
  return (
    <div className="flex flex-col gap-3">
      <dl className="divide-y divide-separator-border border-y border-separator-border text-body-regular">
        {changes.map(({ kind, from, to, short }) => (
          <div key={kind} className="flex items-center justify-between gap-4 py-2">
            <dt className="text-text-secondary">{formatMessage(PLAN_LIMIT_LABELS[kind])}</dt>
            <dd className="flex items-center gap-2 tabular-nums">
              <span className="text-text-secondary">{amount(from)}</span>
              <RiArrowRightLine
                role="img"
                aria-label={formatMessage({ id: "feature.plan.request.changesTo", defaultMessage: "changes to" })}
                className="size-4 text-foreground-icon-secondary"
              />
              <span
                className={cx(
                  "min-w-8 text-end text-body-medium",
                  short ? "text-status-orange-text" : "text-text-primary",
                )}
              >
                {amount(to)}
              </span>
            </dd>
          </div>
        ))}
      </dl>
      {changes.some(({ short }) => short) ? (
        <StatusCopy>
          {formatMessage({
            id: "feature.plan.request.fallsShort",
            defaultMessage:
              "You already use more than this plan includes. What you have keeps working, but you can't add more.",
          })}
        </StatusCopy>
      ) : null}
    </div>
  );
}
