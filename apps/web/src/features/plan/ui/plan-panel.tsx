import type { Plan } from "@mtt/contracts";
import { Alert, AlertDescription, AlertTitle } from "@mtt/ui/vendor/reui/alert";
import { Frame, FrameDescription, FrameHeader, FramePanel, FrameTitle } from "@mtt/ui/vendor/reui/frame";
import { RiErrorWarningLine } from "@remixicon/react";
import { useQuery } from "@tanstack/react-query";
import { useRef, useState } from "react";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { DialogPresence } from "@/components/dialog-presence";
import { LoadError } from "@/components/load-error";
import { SkeletonBlock } from "@/components/skeleton-block";
import { SkeletonRows } from "@/components/skeleton-rows";
import { StatusCopy } from "@/components/status-copy";
import { OperatorBox } from "@/features/operator-request/ui/operator-box";
import { PLAN_LIMITS, PlanRequestStage, isOverLimit, planRequestStage } from "@/features/plan/model";
import { useMyPlanQuery, useMyPlanRequestQuery } from "@/features/plan/queries";
import { planRepository } from "@/features/plan/repository";
import { MyPlanRequest } from "@/features/plan/ui/my-plan-request";
import { PlanCards } from "@/features/plan/ui/plan-cards";
import { PlanUsage } from "@/features/plan/ui/plan-usage";
import { RequestPlanDialog } from "@/features/plan/ui/request-plan-dialog";

/** The profile's "Plan" section: the account's plan, what it uses and its latest request, then every plan. */
export function PlanPanel(): ReactElement | null {
  const { formatMessage, formatDate } = useIntl();
  // Not asked for a superuser, who is never limited, so there is no plan to show.
  const planQuery = useMyPlanQuery();
  const plan = planQuery.data;
  const mine = useMyPlanRequestQuery();
  const plans = useQuery(planRepository.list());
  const [requested, setRequested] = useState<Plan | null>(null);
  const statusRef = useRef<HTMLDivElement>(null);

  if (!plan && planQuery.isError) {
    return (
      <Frame className="shadow-card">
        <FrameHeader>
          <FrameTitle>
            <h2>{formatMessage({ id: "feature.plan.panel.title", defaultMessage: "Plan" })}</h2>
          </FrameTitle>
        </FrameHeader>
        <FramePanel>
          <LoadError query={planQuery}>
            {formatMessage({ id: "feature.plan.panel.planError", defaultMessage: "We couldn't load your plan." })}
          </LoadError>
        </FramePanel>
      </Frame>
    );
  }
  // Nothing is shown while the instance limits nobody.
  if (!plan?.limits_enabled) {
    return null;
  }

  const ended = plan.ended_plan;
  const deletion = plan.readings_deletion;
  // Once its plan has started, a request says nothing the plan above doesn't.
  const stage = mine.data ? planRequestStage(mine.data) : null;
  const request = stage === PlanRequestStage.Started || stage === PlanRequestStage.Ended ? null : mine.data;

  return (
    <>
      {/* First on the page: it is the one thing here that is lost for good. */}
      {deletion ? (
        <Alert role="status" variant="warning">
          <RiErrorWarningLine aria-hidden />
          <AlertTitle>
            {formatMessage(
              { id: "feature.plan.panel.deletionTitle", defaultMessage: "Readings are deleted on {date}" },
              { date: formatDate(deletion.delete_after, { dateStyle: "medium" }) },
            )}
          </AlertTitle>
          <AlertDescription>
            {formatMessage(
              {
                id: "feature.plan.panel.readingsDeletion",
                defaultMessage: "Readings from before {until}, unless you start a plan that keeps them first.",
              },
              { until: formatDate(deletion.data_until, { dateStyle: "long" }) },
            )}
          </AlertDescription>
        </Alert>
      ) : null}
      <Frame className="shadow-card">
        <FrameHeader>
          <FrameTitle>
            <h2>
              {formatMessage(
                { id: "feature.plan.header.current", defaultMessage: "{plan} plan" },
                { plan: plan.plan.name },
              )}
            </h2>
          </FrameTitle>
          {plan.ends_at || ended ? (
            <FrameDescription>
              {plan.ends_at
                ? formatMessage(
                    {
                      id: "feature.plan.panel.endsOn",
                      defaultMessage: "Until {endsOn}. Your account then returns to Free.",
                    },
                    { endsOn: formatDate(plan.ends_at, { dateStyle: "long" }) },
                  )
                : null}
              {ended
                ? formatMessage(
                    { id: "feature.plan.panel.ended", defaultMessage: "Your {plan} plan ended on {endedOn}." },
                    { plan: ended.name, endedOn: formatDate(ended.ended_at, { dateStyle: "long" }) },
                  )
                : null}
            </FrameDescription>
          ) : null}
        </FrameHeader>
        <FramePanel>
          <div ref={statusRef} tabIndex={-1} className="flex flex-col gap-5 outline-hidden">
            <PlanUsage plan={plan} />
            {PLAN_LIMITS.some((kind) => isOverLimit(plan, kind)) ? (
              <StatusCopy>
                {formatMessage({
                  id: "feature.plan.panel.overLimit",
                  defaultMessage:
                    "You are over the limits of your plan. Everything keeps working, but you can't add more until you are within the limits or start a higher plan.",
                })}
              </StatusCopy>
            ) : null}
            {plan.note ? (
              <StatusCopy>
                {formatMessage({ id: "feature.plan.panel.note", defaultMessage: "Note: {note}" }, { note: plan.note })}
              </StatusCopy>
            ) : null}
            {mine.isPending ? <SkeletonRows /> : null}
            {request ? (
              <div className="border-t border-separator-border pt-5">
                <MyPlanRequest request={request} current={plan} />
              </div>
            ) : null}
            <LoadError query={mine}>
              {formatMessage({
                id: "feature.plan.plans.requestError",
                defaultMessage: "We couldn't load your request.",
              })}
            </LoadError>
          </div>
        </FramePanel>
      </Frame>
      <Frame className="shadow-card">
        <FrameHeader>
          <FrameTitle>
            <h2>{formatMessage({ id: "feature.plan.plans.title", defaultMessage: "Plans" })}</h2>
          </FrameTitle>
          <FrameDescription>
            {formatMessage({
              id: "feature.plan.panel.billing",
              defaultMessage:
                "An administrator will review each request and arrange plan payments. Prices do not include VAT.",
            })}
          </FrameDescription>
        </FrameHeader>
        <FramePanel className={plans.data ? "p-0" : undefined}>
          <LoadError query={plans}>
            {formatMessage({ id: "feature.plan.plans.loadError", defaultMessage: "We couldn't load the plans." })}
          </LoadError>
          {plans.isPending ? <SkeletonBlock className="h-72" /> : null}
          {plans.data ? (
            <PlanCards plans={plans.data} current={plan} request={mine.data} onRequest={setRequested} />
          ) : null}
        </FramePanel>
      </Frame>
      <OperatorBox plans={plans.data} />
      <DialogPresence>
        {requested ? (
          <RequestPlanDialog
            plan={requested}
            current={plan}
            sentFocusRef={statusRef}
            onClose={() => setRequested(null)}
          />
        ) : null}
      </DialogPresence>
    </>
  );
}
