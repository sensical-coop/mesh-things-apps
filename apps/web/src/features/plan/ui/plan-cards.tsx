import type { OwnerPlan, Plan, PlanRequest } from "@mtt/contracts";
import { cx } from "@mtt/ui/utils";
import { Button } from "@mtt/ui/vendor/boardui/base/buttons/button";
import { RiCheckLine, RiErrorWarningLine, RiSubtractLine } from "@remixicon/react";
import type { ReactElement } from "react";
import { defineMessages, useIntl } from "react-intl";
import type { MessageDescriptor } from "react-intl";
import { StateLabel } from "@/components/state-label";
import {
  CUSTOM,
  PLAN_LIMITS,
  canAskForPlan,
  fallsShort,
  isReturnPlan,
  requestablePlans,
  suggestedPlan,
} from "../model";
import { PlanPrice } from "./plan-price";
import { PlanRequestStatusLabel } from "./plan-request-status-label";

/** What each plan is for, in the reader's language. A plan the catalog adds later shows its own description. */
const PURPOSES: Partial<Record<string, MessageDescriptor>> = defineMessages({
  free: { id: "feature.plan.plans.freeFor", defaultMessage: "To try Mesh Things out." },
  medium: { id: "feature.plan.plans.mediumFor", defaultMessage: "For a community or a small organisation." },
  large: { id: "feature.plan.plans.largeFor", defaultMessage: "For several sites and a larger fleet." },
  custom: { id: "feature.plan.plans.customFor", defaultMessage: "When the other plans fall short." },
});

const INCLUDED_KINDS = ["meshes", "sources", "sinks"] as const;

const INCLUDES: Record<(typeof INCLUDED_KINDS)[number], MessageDescriptor> = defineMessages({
  meshes: {
    id: "feature.plan.plans.includesMeshes",
    defaultMessage:
      "{limit, select, unlimited {Unlimited meshes} other {{limit, plural, =0 {No meshes} one {# mesh} other {# meshes}}}}",
  },
  sources: {
    id: "feature.plan.plans.includesSources",
    defaultMessage:
      "{limit, select, unlimited {Unlimited sources} other {{limit, plural, =0 {No sources} one {# source} other {# sources}}}}",
  },
  sinks: {
    id: "feature.plan.plans.includesSinks",
    defaultMessage:
      "{limit, select, unlimited {Unlimited sinks} other {{limit, plural, =0 {No sinks} one {# sink} other {# sinks}}}}",
  },
});

/**
 * Every plan side by side: what it is for, its price, the devices it allows, a request for it and the
 * rest it includes, marking what falls short of what the account uses. Side by side the rows line up across
 * plans; in a narrow panel the plans stack.
 */
export function PlanCards({
  plans,
  current,
  request,
  onRequest,
}: {
  plans: ReadonlyArray<Plan>;
  current: OwnerPlan;
  /** The owner's latest request, `null` without one. While `undefined` no plan can be asked for. */
  request: PlanRequest | null | undefined;
  onRequest: (plan: Plan) => void;
}): ReactElement {
  const { formatMessage, formatNumber, formatDate } = useIntl();
  const canAsk = request !== undefined && canAskForPlan(request);
  const requestable = new Set(canAsk ? requestablePlans(plans, current) : []);
  const suggested = suggestedPlan(plans, current);

  return (
    <div className="@container">
      <ul className="grid divide-y divide-separator-border @2xl:auto-cols-fr @2xl:grid-flow-col @2xl:grid-rows-[repeat(5,auto)] @2xl:divide-x @2xl:divide-y-0">
        {plans.map((plan) => {
          const isCurrent = plan.code === current.plan.code;
          const purpose = PURPOSES[plan.code];
          const unset = plan.code === CUSTOM ? "agreed" : "unlimited";
          // Their own plan says so in its usage, above.
          const shortOf = new Set(isCurrent ? [] : PLAN_LIMITS.filter((kind) => fallsShort(plan, current.usage, kind)));
          return (
            <li
              key={plan.code}
              className={cx(
                "flex min-w-0 flex-col gap-4 px-4 py-5 @2xl:row-span-5 @2xl:grid @2xl:grid-rows-subgrid @2xl:gap-5",
                isCurrent && "bg-background-primary-default",
              )}
            >
              <div className="flex flex-col gap-1">
                <h3 className="truncate text-title-3-semibold text-text-primary">{plan.name}</h3>
                <p className="text-caption-1-regular text-pretty text-text-secondary">
                  {purpose ? formatMessage(purpose) : plan.description}
                </p>
                {shortOf.size > 0 ? (
                  <p className="text-caption-1-medium text-status-orange-text">
                    {formatMessage({ id: "feature.plan.plans.fallsShort", defaultMessage: "Less than you use" })}
                  </p>
                ) : null}
              </div>
              <PlanPrice plan={plan} />
              <p className="flex flex-wrap items-baseline gap-x-2 @2xl:flex-col">
                <span
                  className={cx(
                    "text-title-3-semibold tabular-nums",
                    shortOf.has("active_devices") ? "text-status-orange-text" : "text-text-primary",
                  )}
                >
                  {plan.max_active_devices == null
                    ? formatMessage(
                        {
                          id: "feature.plan.plans.unset",
                          defaultMessage: "{limit, select, agreed {As agreed} other {Unlimited}}",
                        },
                        { limit: unset },
                      )
                    : formatNumber(plan.max_active_devices)}
                </span>{" "}
                <span className="text-caption-1-regular text-text-secondary">
                  {formatMessage(
                    {
                      id: "feature.plan.plans.devices",
                      defaultMessage: "{count, plural, one {active device} other {active devices}}",
                    },
                    { count: plan.max_active_devices ?? 0 },
                  )}
                </span>
              </p>
              <div className="flex min-h-8 items-center empty:hidden @2xl:empty:flex">
                {requestable.has(plan) ? (
                  <Button
                    type="button"
                    size="xs"
                    variant={plan === suggested ? "primary" : "secondary"}
                    className="w-full"
                    onClick={() => onRequest(plan)}
                  >
                    {isCurrent
                      ? formatMessage(
                          { id: "feature.plan.plans.renew", defaultMessage: "Renew {plan}" },
                          { plan: plan.name },
                        )
                      : formatMessage(
                          { id: "feature.plan.plans.request", defaultMessage: "Request {plan}" },
                          { plan: plan.name },
                        )}
                  </Button>
                ) : request && !canAsk && request.plan === plan.code ? (
                  <PlanRequestStatusLabel request={request} />
                ) : isCurrent ? (
                  <StateLabel>
                    {formatMessage({ id: "feature.plan.plans.current", defaultMessage: "Your plan" })}
                  </StateLabel>
                ) : current.ends_at && isReturnPlan(plan, current) ? (
                  <StateLabel>
                    {formatMessage(
                      { id: "feature.plan.plans.returnsOn", defaultMessage: "From {date}" },
                      { date: formatDate(current.ends_at, { dateStyle: "medium" }) },
                    )}
                  </StateLabel>
                ) : null}
              </div>
              <ul className="grid gap-x-4 gap-y-2 text-body-regular text-pretty @sm:grid-cols-2 @2xl:grid-cols-1 @2xl:content-start">
                {plan.code === CUSTOM ? (
                  <li className="flex gap-2">
                    <RiCheckLine aria-hidden className="mt-0.5 size-4 shrink-0 text-foreground-icon-secondary" />
                    {formatMessage({
                      id: "feature.plan.plans.restAsAgreed",
                      defaultMessage: "Meshes, sources and sinks as agreed",
                    })}
                  </li>
                ) : (
                  INCLUDED_KINDS.map((kind) => {
                    const limit = plan[`max_${kind}`];
                    const short = shortOf.has(kind);
                    const Icon = short ? RiErrorWarningLine : limit === 0 ? RiSubtractLine : RiCheckLine;
                    return (
                      <li
                        key={kind}
                        className={cx(
                          "flex gap-2",
                          short ? "text-status-orange-text" : limit === 0 ? "text-text-secondary" : undefined,
                        )}
                      >
                        <Icon
                          aria-hidden
                          className={cx("mt-0.5 size-4 shrink-0", short ? undefined : "text-foreground-icon-secondary")}
                        />
                        {formatMessage(INCLUDES[kind], { limit: limit ?? "unlimited" })}
                        {short ? (
                          <span className="sr-only">
                            {formatMessage({
                              id: "feature.plan.plans.fallsShort",
                              defaultMessage: "Less than you use",
                            })}
                          </span>
                        ) : null}
                      </li>
                    );
                  })
                )}
                <li className="flex gap-2">
                  <RiCheckLine aria-hidden className="mt-0.5 size-4 shrink-0 text-foreground-icon-secondary" />
                  {plan.retention_days == null
                    ? formatMessage({
                        id: "feature.plan.plans.readingsAsInTerms",
                        defaultMessage: "Readings kept as in the terms",
                      })
                    : formatMessage(
                        {
                          id: "feature.plan.plans.readingsFor",
                          defaultMessage: "Readings kept for {days, plural, one {# day} other {# days}}",
                        },
                        { days: plan.retention_days },
                      )}
                </li>
              </ul>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
