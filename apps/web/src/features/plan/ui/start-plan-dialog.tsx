import type { PlanRequest } from "@mtt/contracts";
import { Button } from "@mtt/ui/vendor/boardui/base/buttons/button";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { Modal } from "@/components/modal";
import { StatusCopy } from "@/components/status-copy";
import { planEndFrom } from "@/features/plan/model";
import { planRepository } from "@/features/plan/repository";
import { formLevelMessage } from "@/lib/api-errors";
import { dialogActionsClass } from "@/lib/dialog-actions";

export type StartPlanDialogProps = {
  request: Pick<PlanRequest, "plan_name" | "months"> | null;
  onClose: () => void;
};

/** Starting is the one step that cannot be undone, so it asks first and says when the plan will end. */
export function StartPlanDialog({ request, onClose }: StartPlanDialogProps): ReactElement {
  const { formatMessage, formatDate } = useIntl();
  const queryClient = useQueryClient();
  const start = useMutation({
    ...planRepository.start(),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: planRepository.mineKey() }),
        queryClient.invalidateQueries({ queryKey: planRepository.myRequestKey() }),
      ]);
      close();
    },
  });

  function close() {
    start.reset();
    onClose();
  }

  const endsOn = request ? formatDate(planEndFrom(new Date(), request.months), { dateStyle: "long" }) : "";

  return (
    <Modal
      open={request !== null}
      title={formatMessage(
        { id: "feature.plan.start.title", defaultMessage: "Start the {plan} plan" },
        { plan: request?.plan_name ?? "" },
      )}
      description={formatMessage(
        {
          id: "feature.plan.start.description",
          defaultMessage:
            "Your account moves to the plan now, for {months, plural, one {# month} other {# months}}, until {endsOn}. A started plan can't be paused, and your account returns to Free when it ends.",
        },
        { months: request?.months ?? 0, endsOn },
      )}
      onClose={close}
    >
      <div className="flex flex-col gap-5">
        {start.error ? (
          <StatusCopy>
            {formLevelMessage(start.error) ??
              formatMessage({ id: "feature.plan.start.error", defaultMessage: "The plan didn't start. Try again." })}
          </StatusCopy>
        ) : null}
        <div className={dialogActionsClass}>
          <Button type="button" variant="secondary" size="small" onClick={close}>
            {formatMessage({ id: "feature.plan.start.cancel", defaultMessage: "Not yet" })}
          </Button>
          <Button type="button" size="small" disabled={start.isPending} onClick={() => start.mutate()}>
            {start.isPending
              ? formatMessage({ id: "feature.plan.start.starting", defaultMessage: "Starting" })
              : formatMessage({ id: "feature.plan.start.confirm", defaultMessage: "Start plan" })}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
