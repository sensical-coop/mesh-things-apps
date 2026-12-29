import type { OwnerPlan, PlanRequest } from "@mtt/contracts";
import { Button } from "@mtt/ui/vendor/boardui/base/buttons/button";
import { useMutation } from "@tanstack/react-query";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { ErrorCopy } from "@/components/error-copy";
import { Modal } from "@/components/modal";
import { StatusCopy } from "@/components/status-copy";
import { planEndFrom } from "@/features/plan/model";
import { planRepository } from "@/features/plan/repository";
import { formLevelMessage } from "@/lib/api-errors";
import { dialogActionsClass } from "@/lib/dialog-actions";

export type StartPlanDialogProps = {
  request: Pick<PlanRequest, "plan_name" | "months">;
  current: Pick<OwnerPlan, "plan" | "ends_at">;
  onClose: () => void;
};

/** Starting is the one step that cannot be undone, so it asks first, saying when the plan will end and what time is lost. */
export function StartPlanDialog({ request, current, onClose }: StartPlanDialogProps): ReactElement {
  const { formatMessage, formatDate } = useIntl();
  const start = useMutation({ ...planRepository.start(), onSuccess: onClose });
  const endsOn = formatDate(planEndFrom(new Date(), request.months), { dateStyle: "long" });

  return (
    <Modal
      title={formatMessage(
        { id: "feature.plan.start.title", defaultMessage: "Start the {plan} plan" },
        { plan: request.plan_name },
      )}
      description={formatMessage(
        {
          id: "feature.plan.start.description",
          defaultMessage:
            "Your account moves to the plan now, for {months, plural, one {# month} other {# months}}, until {endsOn}. A started plan can't be paused, and your account returns to Free when it ends.",
        },
        { months: request.months, endsOn },
      )}
      onClose={onClose}
    >
      <div className="flex flex-col gap-5">
        {current.ends_at ? (
          <StatusCopy className="text-status-orange-text">
            {formatMessage(
              {
                id: "feature.plan.start.replaces",
                defaultMessage:
                  "Your {plan} plan runs until {endsOn}. Starting now replaces it, and the time it has left is not added.",
              },
              { plan: current.plan.name, endsOn: formatDate(current.ends_at, { dateStyle: "long" }) },
            )}
          </StatusCopy>
        ) : null}
        {start.error ? (
          <ErrorCopy>
            {formLevelMessage(start.error) ??
              formatMessage({ id: "feature.plan.start.error", defaultMessage: "The plan didn't start. Try again." })}
          </ErrorCopy>
        ) : null}
        <div className={dialogActionsClass}>
          <Button type="button" variant="secondary" size="xs" onClick={onClose}>
            {formatMessage({ id: "feature.plan.start.cancel", defaultMessage: "Not yet" })}
          </Button>
          <Button type="button" size="xs" disabled={start.isPending} onClick={() => start.mutate()}>
            {start.isPending
              ? formatMessage({ id: "feature.plan.start.starting", defaultMessage: "Starting" })
              : formatMessage({ id: "feature.plan.start.confirm", defaultMessage: "Start plan" })}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
