import { OperatorRequestDecision as OperatorRequestDecisionSchema } from "@mtt/contracts";
import type { OperatorRequestAdmin } from "@mtt/contracts";
import { OperatorRequestDecision } from "@mtt/domain/operator-request/status";
import { Button } from "@mtt/ui/vendor/boardui/base/buttons/button";
import { FieldGroup } from "@mtt/ui/vendor/shadcn/field";
import { Textarea } from "@mtt/ui/vendor/shadcn/textarea";
import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import type { FormEvent, ReactElement } from "react";
import { useIntl } from "react-intl";
import { ErrorCopy } from "@/components/error-copy";
import { FormField } from "@/components/form/form-field";
import { Modal } from "@/components/modal";
import { operatorRequestRepository } from "@/features/operator-request/repository";
import { issueErrors, readApiError, withReason } from "@/lib/api-errors";
import { dialogActionsClass } from "@/lib/dialog-actions";

export type OperatorRequestDeciding = {
  request: Pick<OperatorRequestAdmin, "id" | "owner_name" | "owner_email" | "reason">;
  decision: OperatorRequestDecision;
};

export type DecideOperatorRequestDialogProps = {
  deciding: OperatorRequestDeciding;
  onClose: () => void;
};

export function DecideOperatorRequestDialog({ deciding, onClose }: DecideOperatorRequestDialogProps): ReactElement {
  const { request, decision } = deciding;
  const { formatMessage } = useIntl();
  const [errors, setErrors] = useState<Record<string, string>>({});
  const decide = useMutation({
    ...operatorRequestRepository.decide(),
    onSuccess: onClose,
    onError: (error) => setErrors(readApiError(error).fields),
  });
  const approving = decision === OperatorRequestDecision.Approve;
  const conflict = decide.error ? readApiError(decide.error).status === 409 : false;

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const parsed = OperatorRequestDecisionSchema.safeParse({ decision, note: String(form.get("note") ?? "").trim() });
    if (!parsed.success) {
      setErrors(issueErrors(parsed.error.issues));
      return;
    }
    setErrors({});
    decide.mutate({ requestId: request.id, data: parsed.data });
  }

  return (
    <Modal
      title={
        approving
          ? formatMessage({
              id: "feature.operatorRequest.decide.approveTitle",
              defaultMessage: "Approve operator request",
            })
          : formatMessage({
              id: "feature.operatorRequest.decide.rejectTitle",
              defaultMessage: "Reject operator request",
            })
      }
      description={
        approving
          ? formatMessage(
              {
                id: "feature.operatorRequest.decide.approveDescription",
                defaultMessage:
                  "{name} ({email}) will become an operator and can add sources. They will receive an email with your note.",
              },
              { name: request.owner_name, email: request.owner_email },
            )
          : formatMessage(
              {
                id: "feature.operatorRequest.decide.rejectDescription",
                defaultMessage:
                  "{name} ({email}) will remain a member and receive an email with your note. They can send a new request later.",
              },
              { name: request.owner_name, email: request.owner_email },
            )
      }
      onClose={onClose}
    >
      <form className="flex flex-col gap-5" onSubmit={onSubmit}>
        <blockquote className="border-l-2 border-separator-border pl-3 text-body-regular text-text-secondary">
          {request.reason}
        </blockquote>
        <FieldGroup>
          <FormField
            id="operator-request-note"
            label={formatMessage({
              id: "feature.operatorRequest.decide.note",
              defaultMessage: "Note to the requester",
            })}
            hint={formatMessage({
              id: "feature.operatorRequest.decide.noteHint",
              defaultMessage: "Optional. Included in the email.",
            })}
            error={errors.note}
          >
            <Textarea id="operator-request-note" name="note" maxLength={2000} />
          </FormField>
        </FieldGroup>
        {decide.error ? (
          <ErrorCopy>
            {conflict
              ? formatMessage({
                  id: "feature.operatorRequest.decide.conflict",
                  defaultMessage: "Someone already decided this request. Close and refresh the list.",
                })
              : withReason(
                  formatMessage({
                    id: "feature.operatorRequest.decide.error",
                    defaultMessage: "The decision was not saved. Try again.",
                  }),
                  decide.error,
                )}
          </ErrorCopy>
        ) : null}
        <div className={dialogActionsClass}>
          <Button type="button" variant="secondary" size="xs" onClick={onClose}>
            {formatMessage({ id: "feature.operatorRequest.decide.cancel", defaultMessage: "Cancel" })}
          </Button>
          <Button type="submit" size="xs" variant={approving ? "primary" : "danger"} disabled={decide.isPending}>
            {decide.isPending
              ? formatMessage({ id: "feature.operatorRequest.decide.saving", defaultMessage: "Saving" })
              : approving
                ? formatMessage({
                    id: "feature.operatorRequest.decide.approve",
                    defaultMessage: "Approve and make operator",
                  })
                : formatMessage({ id: "feature.operatorRequest.decide.reject", defaultMessage: "Reject request" })}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
