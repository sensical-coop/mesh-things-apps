import { PlanRequestDecision as PlanRequestDecisionSchema } from "@mtt/contracts";
import type { PlanRequestAdmin } from "@mtt/contracts";
import { OperatorRequestDecision } from "@mtt/domain/operator-request/status";
import { Button } from "@mtt/ui/vendor/boardui/base/buttons/button";
import { FieldGroup } from "@mtt/ui/vendor/shadcn/field";
import { Input } from "@mtt/ui/vendor/shadcn/input";
import { Textarea } from "@mtt/ui/vendor/shadcn/textarea";
import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import type { FormEvent, ReactElement } from "react";
import { useIntl } from "react-intl";
import { ErrorCopy } from "@/components/error-copy";
import { FormField } from "@/components/form/form-field";
import { Modal } from "@/components/modal";
import { PLAN_MONTHS_MAX, PLAN_MONTHS_MIN } from "@/features/plan/model";
import { planRepository } from "@/features/plan/repository";
import { issueErrors, readApiError, withReason } from "@/lib/api-errors";
import { dialogActionsClass } from "@/lib/dialog-actions";

export type PlanRequestDeciding = {
  request: Pick<
    PlanRequestAdmin,
    "id" | "owner_name" | "owner_email" | "plan_name" | "months" | "reason" | "awaiting_start"
  >;
  decision: OperatorRequestDecision;
};

export type DecidePlanRequestDialogProps = {
  deciding: PlanRequestDeciding;
  onClose: () => void;
};

/**
 * Approving leaves the plan for the requester to start, and rejecting a request that's ready to
 * start withdraws its approval. They're emailed the note each time.
 */
export function DecidePlanRequestDialog({ deciding, onClose }: DecidePlanRequestDialogProps): ReactElement {
  const { request, decision } = deciding;
  const { formatMessage } = useIntl();
  const [errors, setErrors] = useState<Record<string, string>>({});
  const decide = useMutation({
    ...planRepository.decide(),
    onSuccess: onClose,
    onError: (error) => setErrors(readApiError(error).fields),
  });
  const approving = decision === OperatorRequestDecision.Approve;
  const conflict = decide.error ? readApiError(decide.error).status === 409 : false;
  const copy = useDecisionCopy(deciding);

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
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
    <Modal title={copy.title} description={copy.description} onClose={onClose}>
      <form className="flex flex-col gap-5" onSubmit={onSubmit}>
        <blockquote className="border-l-2 border-separator-border pl-3 text-body-regular text-text-secondary">
          {request.reason}
        </blockquote>
        <FieldGroup>
          {approving ? (
            <FormField
              id="plan-decision-months"
              label={formatMessage({ id: "feature.plan.decide.months", defaultMessage: "Months" })}
              hint={formatMessage(
                {
                  id: "feature.plan.decide.monthsHint",
                  defaultMessage: "Months requested: {months}. You can approve from {min} to {max}.",
                },
                { months: request.months, min: PLAN_MONTHS_MIN, max: PLAN_MONTHS_MAX },
              )}
              error={errors.months}
            >
              <Input
                id="plan-decision-months"
                name="months"
                inputMode="numeric"
                autoComplete="off"
                defaultValue={request.months}
                aria-invalid={errors.months ? true : undefined}
              />
            </FormField>
          ) : null}
          <FormField
            id="plan-decision-note"
            label={formatMessage({ id: "feature.plan.decide.note", defaultMessage: "Note to the requester" })}
            hint={
              approving
                ? formatMessage({
                    id: "feature.plan.decide.noteHint",
                    defaultMessage: "Optional. It is included in the email and saved with the plan.",
                  })
                : formatMessage({
                    id: "feature.plan.decide.rejectNoteHint",
                    defaultMessage: "Optional. Included in the email.",
                  })
            }
            error={errors.note}
          >
            <Textarea id="plan-decision-note" name="note" maxLength={2000} />
          </FormField>
        </FieldGroup>
        {decide.error ? (
          <ErrorCopy>
            {conflict
              ? copy.conflict
              : withReason(
                  formatMessage({
                    id: "feature.plan.decide.error",
                    defaultMessage: "The decision was not saved. Try again.",
                  }),
                  decide.error,
                )}
          </ErrorCopy>
        ) : null}
        <div className={dialogActionsClass}>
          <Button type="button" variant="secondary" size="xs" onClick={onClose}>
            {formatMessage({ id: "feature.plan.decide.cancel", defaultMessage: "Cancel" })}
          </Button>
          <Button type="submit" size="xs" variant={approving ? "primary" : "danger"} disabled={decide.isPending}>
            {decide.isPending
              ? formatMessage({ id: "feature.plan.decide.saving", defaultMessage: "Saving" })
              : copy.submit}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

type DecisionCopy = { title: string; description: string; submit: string; conflict: string };

function useDecisionCopy({ request, decision }: PlanRequestDeciding): DecisionCopy {
  const { formatMessage } = useIntl();
  const requester = { name: request.owner_name, email: request.owner_email, plan: request.plan_name };
  const decided = formatMessage({
    id: "feature.plan.decide.conflict",
    defaultMessage: "This request has already been decided. Close this dialog and refresh the list.",
  });
  if (decision === OperatorRequestDecision.Approve) {
    return {
      title: formatMessage({ id: "feature.plan.decide.approveTitle", defaultMessage: "Approve plan request" }),
      description: formatMessage(
        {
          id: "feature.plan.decide.approveDescription",
          defaultMessage:
            "{name} ({email}) will receive an email with your note, and can then start the {plan} plan. The months count from the day they start it.",
        },
        requester,
      ),
      submit: formatMessage({ id: "feature.plan.decide.approve", defaultMessage: "Approve request" }),
      conflict: decided,
    };
  }
  if (request.awaiting_start) {
    return {
      title: formatMessage({ id: "feature.plan.decide.withdrawTitle", defaultMessage: "Withdraw approval" }),
      description: formatMessage(
        {
          id: "feature.plan.decide.withdrawDescription",
          defaultMessage:
            "{name} ({email}) will no longer be able to start the {plan} plan, and will receive an email with your note. They can send a new request later.",
        },
        requester,
      ),
      submit: formatMessage({ id: "feature.plan.decide.withdraw", defaultMessage: "Withdraw approval" }),
      conflict: formatMessage({
        id: "feature.plan.decide.withdrawConflict",
        defaultMessage:
          "This plan has already been started, or its approval withdrawn. Close this dialog and refresh the list.",
      }),
    };
  }
  return {
    title: formatMessage({ id: "feature.plan.decide.rejectTitle", defaultMessage: "Reject plan request" }),
    description: formatMessage(
      {
        id: "feature.plan.decide.rejectDescription",
        defaultMessage:
          "{name} ({email}) will keep their current plan and receive an email with your note. They can send a new request later.",
      },
      requester,
    ),
    submit: formatMessage({ id: "feature.plan.decide.reject", defaultMessage: "Reject request" }),
    conflict: decided,
  };
}
