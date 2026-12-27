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
  deciding: OperatorRequestDeciding | null;
  onClose: () => void;
};

function DecideBody({ deciding, onClose }: { deciding: OperatorRequestDeciding; onClose: () => void }): ReactElement {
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
  );
}

/** The modal stays mounted while it fades; its body, with the note and errors, goes with it. */
export function DecideOperatorRequestDialog({
  deciding,
  onClose,
}: DecideOperatorRequestDialogProps): ReactElement | null {
  const { formatMessage } = useIntl();
  // Keep the last decision on screen while the modal fades out.
  const [shown, setShown] = useState(deciding);
  if (deciding && deciding !== shown) {
    setShown(deciding);
  }
  if (!shown) {
    return null;
  }
  const { request, decision } = shown;
  const approving = decision === OperatorRequestDecision.Approve;
  return (
    <Modal
      open={deciding !== null}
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
                defaultMessage: "{name} ({email}) becomes an operator and can add sources. They're emailed your note.",
              },
              { name: request.owner_name, email: request.owner_email },
            )
          : formatMessage(
              {
                id: "feature.operatorRequest.decide.rejectDescription",
                defaultMessage: "{name} ({email}) stays a member and is emailed your note. They can ask again later.",
              },
              { name: request.owner_name, email: request.owner_email },
            )
      }
      onClose={onClose}
    >
      <DecideBody deciding={shown} onClose={onClose} />
    </Modal>
  );
}
