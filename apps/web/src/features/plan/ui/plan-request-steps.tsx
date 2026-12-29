import type { PlanRequest } from "@mtt/contracts";
import { cx } from "@mtt/ui/utils";
import { RiCheckboxBlankCircleLine, RiCheckboxCircleFill, RiCloseCircleFill, RiTimeFill } from "@remixicon/react";
import type { ReactElement, ReactNode } from "react";
import { useIntl } from "react-intl";
import { useFormatters } from "@/hooks/use-formatters";
import { PlanRequestStage, planRequestStage } from "../model";

const ICONS = {
  done: RiCheckboxCircleFill,
  current: RiTimeFill,
  failed: RiCloseCircleFill,
  next: RiCheckboxBlankCircleLine,
} as const;

type Step = { key: string; state: keyof typeof ICONS; title: string; detail: string | null; action?: ReactNode };

/** A request on its way to a plan: asked for, decided by a superuser, started by its owner. A rejected one stops there. */
export function PlanRequestSteps({
  request,
  startAction,
}: {
  request: PlanRequest;
  /** Shown on the last step once the plan can be started. */
  startAction: ReactNode;
}): ReactElement {
  const { formatMessage } = useIntl();
  const { formatWhen } = useFormatters();
  const stage = planRequestStage(request);
  const decidedOn = request.decided_at ? formatWhen(request.decided_at) : null;

  const steps: Array<Step> = [
    {
      key: "sent",
      state: "done",
      title: formatMessage({ id: "feature.plan.steps.sent", defaultMessage: "Sent" }),
      detail: formatWhen(request.created_at),
    },
  ];
  if (stage === PlanRequestStage.Rejected) {
    steps.push({
      key: "decision",
      state: "failed",
      title: formatMessage({ id: "feature.plan.status.rejected", defaultMessage: "Rejected" }),
      detail: decidedOn,
    });
  } else {
    const pending = stage === PlanRequestStage.Pending;
    steps.push(
      {
        key: "decision",
        state: pending ? "current" : "done",
        title: pending
          ? formatMessage({ id: "feature.plan.status.pending", defaultMessage: "Pending" })
          : formatMessage({ id: "feature.plan.steps.approved", defaultMessage: "Approved" }),
        detail: pending
          ? formatMessage({
              id: "feature.plan.panel.pending",
              defaultMessage: "A superuser will review it. You'll get an email with the decision.",
            })
          : decidedOn,
      },
      {
        key: "start",
        state: pending ? "next" : "current",
        title: pending
          ? formatMessage({ id: "feature.plan.steps.start", defaultMessage: "You start it" })
          : formatMessage({ id: "feature.plan.status.readyToStart", defaultMessage: "Ready to start" }),
        detail: formatMessage({
          id: "feature.plan.steps.startDetail",
          defaultMessage: "When you choose. The months count from then, and it can't be paused.",
        }),
        action: pending ? undefined : startAction,
      },
    );
  }

  return (
    <div className="@container">
      <ol className="flex flex-col @2xl:grid @2xl:grid-cols-3">
        {steps.map(({ key, state, title, detail, action }, index) => {
          const Icon = ICONS[state];
          return (
            <li key={key} aria-current={state === "current" ? "step" : undefined} className="flex gap-2 @2xl:flex-col">
              <div className="flex shrink-0 flex-col items-center gap-1 @2xl:-ms-0.5 @2xl:flex-row @2xl:gap-2">
                <Icon
                  aria-hidden
                  className={cx(
                    "size-5 shrink-0",
                    state === "current"
                      ? "text-status-orange-fill"
                      : state === "next"
                        ? "text-foreground-icon-secondary"
                        : "text-foreground-icon-primary",
                  )}
                />
                {index < steps.length - 1 ? (
                  <span
                    aria-hidden
                    className="w-px flex-1 bg-separator-border-strong @2xl:me-2 @2xl:h-px @2xl:w-auto"
                  />
                ) : null}
              </div>
              <div
                className={cx("flex min-w-0 flex-col gap-0.5 @2xl:pe-6", index < steps.length - 1 && "pb-4 @2xl:pb-0")}
              >
                <span
                  className={cx("text-body-medium", state === "next" ? "text-text-secondary" : "text-text-primary")}
                >
                  {title}
                </span>
                {detail ? (
                  <span className="text-caption-1-regular text-pretty text-text-secondary">{detail}</span>
                ) : null}
                {action ? <div className="mt-2">{action}</div> : null}
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
