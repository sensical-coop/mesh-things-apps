import type { OwnerPlan, PlanRequest } from "@mtt/contracts";
import { Button } from "@mtt/ui/vendor/boardui/base/buttons/button";
import { useState } from "react";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { DialogPresence } from "@/components/dialog-presence";
import { StatusCopy } from "@/components/status-copy";
import { PlanRequestStage, planRequestStage } from "@/features/plan/model";
import { PlanRequestSteps } from "./plan-request-steps";
import { StartPlanDialog } from "./start-plan-dialog";

/** Where the owner's latest request stands and, once a superuser approves it, the button that starts its plan. */
export function MyPlanRequest({ request, current }: { request: PlanRequest; current: OwnerPlan }): ReactElement {
  const { formatMessage } = useIntl();
  const [startingId, setStartingId] = useState<string | null>(null);
  // The API starts whichever approval is waiting, so the dialog closes once that is no longer the one it was opened for.
  const starting = startingId === request.id && planRequestStage(request) === PlanRequestStage.ReadyToStart;

  return (
    <div className="flex flex-col gap-4">
      <h3 className="text-body-medium text-text-primary">
        {formatMessage(
          {
            id: "feature.plan.panel.lastRequest",
            defaultMessage: "Your request for {plan}, {months, plural, one {# month} other {# months}}",
          },
          { plan: request.plan_name, months: request.months },
        )}
      </h3>
      <PlanRequestSteps
        request={request}
        startAction={
          <Button type="button" size="xs" onClick={() => setStartingId(request.id)}>
            {formatMessage(
              { id: "feature.plan.start.title", defaultMessage: "Start the {plan} plan" },
              { plan: request.plan_name },
            )}
          </Button>
        }
      />
      {request.decision_note ? (
        <StatusCopy>
          {formatMessage(
            { id: "feature.plan.panel.note", defaultMessage: "Note: {note}" },
            { note: request.decision_note },
          )}
        </StatusCopy>
      ) : null}
      <DialogPresence>
        {starting ? <StartPlanDialog request={request} current={current} onClose={() => setStartingId(null)} /> : null}
      </DialogPresence>
    </div>
  );
}
