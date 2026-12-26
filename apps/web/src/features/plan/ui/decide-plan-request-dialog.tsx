import { PlanRequestDecision as PlanRequestDecisionSchema } from "@mtt/contracts";
import type { PlanRequestAdmin } from "@mtt/contracts";
import { OperatorRequestDecision } from "@mtt/domain/operator-request/status";
import { Button } from "@mtt/ui/vendor/boardui/base/buttons/button";
import { FieldGroup } from "@mtt/ui/vendor/shadcn/field";
import { Input } from "@mtt/ui/vendor/shadcn/input";
import { Textarea } from "@mtt/ui/vendor/shadcn/textarea";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import type { FormEvent, ReactElement } from "react";
import { useIntl } from "react-intl";
import { FormField } from "@/components/form/form-field";
import { Modal } from "@/components/modal";
import { StatusCopy } from "@/components/status-copy";
import { PLAN_MONTHS_MAX, PLAN_MONTHS_MIN } from "@/features/plan/model";
import { planRepository } from "@/features/plan/repository";
import { formLevelMessage, issueErrors, readApiError } from "@/lib/api-errors";
import { dialogActionsClass } from "@/lib/dialog-actions";

export type DecidePlanRequestDialogProps = {
  request: Pick<PlanRequestAdmin, "id" | "owner_name" | "owner_email" | "plan_name" | "months" | "reason"> | null;
  decision: OperatorRequestDecision;
  onClose: () => void;
};

/** Approving leaves the plan for the requester to start; either way they're emailed the note. */
export function DecidePlanRequestDialog({ request, decision, onClose }: DecidePlanRequestDialogProps): ReactElement {
  const { formatMessage } = useIntl();
  const queryClient = useQueryClient();
  const [errors, setErrors] = useState<Record<string, string>>({});
  const decide = useMutation({
    ...planRepository.decide(),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: planRepository.requestsKey() });
      close();
    },
    onError: (error) => setErrors(readApiError(error).fields),
  });
  const approving = decision === OperatorRequestDecision.Approve;
  const conflict = decide.error ? readApiError(decide.error).status === 409 : false;

  function close() {
    setErrors({});
    decide.reset();
    onClose();
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!request) {
      return;
    }
    const form = new FormData(event.currentTarget);
    const parsed = PlanRequestDecisionSchema.safeParse({
      decision,
      note: String(form.get("note") ?? "").trim(),
      months: approving ? Number(form.get("months")) : null,
    });
    if (!parsed.success) {
      setErrors(issueErrors(parsed.error.issues));
      return;
    }
    setErrors({});
    decide.mutate({ requestId: request.id, data: parsed.data });
  }

  return (
    <Modal
      open={request !== null}
      title={
        approving
          ? formatMessage({ id: "feature.plan.decide.approveTitle", defaultMessage: "Approve plan request" })
          : formatMessage({ id: "feature.plan.decide.rejectTitle", defaultMessage: "Reject plan request" })
      }
      description={
        request
          ? approving
            ? formatMessage(
                {
                  id: "feature.plan.decide.approveDescription",
                  defaultMessage:
                    "{name} ({email}) can then start the {plan} plan. The months count from when they start it, and they're emailed your note.",
                },
                { name: request.owner_name, email: request.owner_email, plan: request.plan_name },
              )
            : formatMessage(
                {
                  id: "feature.plan.decide.rejectDescription",
                  defaultMessage:
                    "{name} ({email}) keeps their plan and is emailed your note. They can ask again later.",
                },
                { name: request.owner_name, email: request.owner_email },
              )
          : ""
      }
      onClose={close}
    >
      <form key={request?.id ?? "none"} className="flex flex-col gap-5" onSubmit={onSubmit}>
        {request ? (
          <blockquote className="border-l-2 border-separator-border pl-3 text-body-regular text-text-secondary">
            {request.reason}
          </blockquote>
        ) : null}
        <FieldGroup>
          {approving ? (
            <FormField
              id="plan-decision-months"
              label={formatMessage({ id: "feature.plan.decide.months", defaultMessage: "Months" })}
              hint={formatMessage(
                {
                  id: "feature.plan.decide.monthsHint",
                  defaultMessage: "Asked for: {months}. Change it to approve more or fewer, from {min} to {max}.",
                },
                { months: request?.months ?? 0, min: PLAN_MONTHS_MIN, max: PLAN_MONTHS_MAX },
              )}
              error={errors.months}
            >
              <Input
                id="plan-decision-months"
                name="months"
                inputMode="numeric"
                autoComplete="off"
                defaultValue={request?.months}
                aria-invalid={errors.months ? true : undefined}
              />
            </FormField>
          ) : null}
          <FormField
            id="plan-decision-note"
            label={formatMessage({ id: "feature.plan.decide.note", defaultMessage: "Note to the requester" })}
            hint={formatMessage({
              id: "feature.plan.decide.noteHint",
              defaultMessage: "Optional. Included in the email, and kept on the plan once started.",
            })}
            error={errors.note}
          >
            <Textarea id="plan-decision-note" name="note" maxLength={2000} />
          </FormField>
        </FieldGroup>
        {decide.error ? (
          <StatusCopy>
            {conflict
              ? formatMessage({
                  id: "feature.plan.decide.conflict",
                  defaultMessage: "Someone already decided this request. Close and refresh the list.",
                })
              : formatMessage({
                  id: "feature.plan.decide.error",
                  defaultMessage: "The decision was not saved. Try again.",
                })}
            {!conflict && formLevelMessage(decide.error) ? ` ${formLevelMessage(decide.error)}` : ""}
          </StatusCopy>
        ) : null}
        <div className={dialogActionsClass}>
          <Button type="button" variant="secondary" size="small" onClick={close}>
            {formatMessage({ id: "feature.plan.decide.cancel", defaultMessage: "Cancel" })}
          </Button>
          <Button type="submit" size="small" variant={approving ? "primary" : "danger"} disabled={decide.isPending}>
            {decide.isPending
              ? formatMessage({ id: "feature.plan.decide.saving", defaultMessage: "Saving" })
              : approving
                ? formatMessage({ id: "feature.plan.decide.approve", defaultMessage: "Approve request" })
                : formatMessage({ id: "feature.plan.decide.reject", defaultMessage: "Reject request" })}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
