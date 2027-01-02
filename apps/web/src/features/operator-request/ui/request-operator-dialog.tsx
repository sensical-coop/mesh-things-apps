import { OperatorRequestCreate } from "@mtt/contracts";
import { Button } from "@mtt/ui/vendor/boardui/base/buttons/button";
import { FieldGroup } from "@mtt/ui/vendor/shadcn/field";
import { Textarea } from "@mtt/ui/vendor/shadcn/textarea";
import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import type { FormEvent, ReactElement, RefObject } from "react";
import { useIntl } from "react-intl";
import { ErrorCopy } from "@/components/error-copy";
import { FormField } from "@/components/form/form-field";
import { Modal } from "@/components/modal";
import { operatorRequestRepository } from "@/features/operator-request/repository";
import { formLevelMessage, issueErrors, readApiError } from "@/lib/api-errors";
import { dialogActionsClass } from "@/lib/dialog-actions";

export type RequestOperatorDialogProps = {
  /** Takes the focus once the request is sent, as the button that opened the dialog is gone by then. */
  sentFocusRef: RefObject<HTMLElement | null>;
  onClose: () => void;
};

/** Why a member wants the operator role: the request an administrator reviews. */
export function RequestOperatorDialog({ sentFocusRef, onClose }: RequestOperatorDialogProps): ReactElement {
  const { formatMessage } = useIntl();
  const [errors, setErrors] = useState<Record<string, string>>({});
  const create = useMutation({
    ...operatorRequestRepository.create(),
    onSuccess: onClose,
    onError: (error) => setErrors(readApiError(error).fields),
  });

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const parsed = OperatorRequestCreate.safeParse({ reason: String(form.get("reason") ?? "").trim() });
    if (!parsed.success || parsed.data.reason === "") {
      setErrors(
        parsed.success
          ? {
              reason: formatMessage({
                id: "feature.operatorRequest.panel.reasonRequired",
                defaultMessage: "Enter a reason for your request.",
              }),
            }
          : issueErrors(parsed.error.issues),
      );
      return;
    }
    setErrors({});
    create.mutate({ data: parsed.data });
  }

  return (
    <Modal
      title={formatMessage({ id: "feature.operatorRequest.panel.submit", defaultMessage: "Request operator role" })}
      description={formatMessage({
        id: "feature.operatorRequest.panel.memberDescription",
        defaultMessage: "Operators can connect other MQTT brokers as sources. An administrator reviews each request.",
      })}
      finalFocus={create.isSuccess ? sentFocusRef : undefined}
      onClose={onClose}
    >
      <form className="flex flex-col gap-5" onSubmit={onSubmit}>
        <FieldGroup>
          <FormField
            id="operator-request-reason"
            label={formatMessage({
              id: "feature.operatorRequest.panel.reason",
              defaultMessage: "Explain why you want to be an operator.",
            })}
            hint={formatMessage({
              id: "feature.operatorRequest.panel.reasonHint",
              defaultMessage:
                "The broker and channel you want to connect, or where you need your data. Only administrators can see this.",
            })}
            error={errors.reason}
          >
            <Textarea id="operator-request-reason" name="reason" required maxLength={2000} />
          </FormField>
        </FieldGroup>
        {create.error && !errors.reason ? (
          <ErrorCopy>
            {readApiError(create.error).status === 429
              ? formatMessage({
                  id: "feature.operatorRequest.panel.throttled",
                  defaultMessage: "Too many requests today. Try again tomorrow.",
                })
              : (formLevelMessage(create.error) ??
                formatMessage({
                  id: "feature.operatorRequest.panel.error",
                  defaultMessage: "The request was not sent. Try again.",
                }))}
          </ErrorCopy>
        ) : null}
        <div className={dialogActionsClass}>
          <Button type="button" variant="secondary" size="xs" onClick={onClose}>
            {formatMessage({ id: "feature.operatorRequest.decide.cancel", defaultMessage: "Cancel" })}
          </Button>
          <Button type="submit" size="xs" disabled={create.isPending}>
            {create.isPending
              ? formatMessage({ id: "feature.operatorRequest.panel.sending", defaultMessage: "Sending request" })
              : formatMessage({
                  id: "feature.operatorRequest.panel.submit",
                  defaultMessage: "Request operator role",
                })}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
