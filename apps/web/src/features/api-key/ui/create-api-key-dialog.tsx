import { apiKeyCreateNameMax, ExpiresInEnum } from "@mtt/contracts";
import { Button } from "@mtt/ui/vendor/boardui/base/buttons/button";
import { Alert, AlertDescription, AlertTitle } from "@mtt/ui/vendor/reui/alert";
import { FieldGroup } from "@mtt/ui/vendor/shadcn/field";
import { Input } from "@mtt/ui/vendor/shadcn/input";
import { RiErrorWarningLine } from "@remixicon/react";
import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import type { FormEvent, ReactElement } from "react";
import { useIntl } from "react-intl";
import { CodeBlock } from "@/components/code-block";
import { ErrorCopy } from "@/components/error-copy";
import { FormField } from "@/components/form/form-field";
import { FormSelect } from "@/components/form/form-select";
import { Modal } from "@/components/modal";
import { apiKeyRepository } from "@/features/api-key/repository";
import { readApiError, withReason } from "@/lib/api-errors";
import { dialogActionsClass } from "@/lib/dialog-actions";

/** Asks for the name and expiry, then shows the key: the one time it can be read. */
export function CreateApiKeyDialog({ onClose }: { onClose: () => void }): ReactElement {
  const { formatMessage } = useIntl();
  const [expiresIn, setExpiresIn] = useState<ExpiresInEnum>("30d");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const create = useMutation({
    ...apiKeyRepository.create(),
    onError: (error) => setErrors(readApiError(error).fields),
  });

  // The key exists only in this dialog, so it can't be dismissed before it arrives.
  function close() {
    if (!create.isPending) {
      onClose();
    }
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const name = String(new FormData(event.currentTarget).get("name") ?? "").trim();
    if (!name) {
      setErrors({
        name: formatMessage({ id: "feature.apiKey.createDialog.nameMissing", defaultMessage: "Give the key a name." }),
      });
      return;
    }
    setErrors({});
    create.mutate({ data: { name, expires_in: expiresIn } });
  }

  if (create.data) {
    return (
      <Modal
        size="wide"
        title={formatMessage(
          { id: "feature.apiKey.created.title", defaultMessage: "Your new key: {name}" },
          { name: create.data.name },
        )}
        description={formatMessage({
          id: "feature.apiKey.created.description",
          defaultMessage: "Copy it now: it isn't shown again.",
        })}
        onClose={close}
      >
        <div className="flex min-w-0 flex-col gap-5">
          <CodeBlock
            code={create.data.api_key}
            label={formatMessage({ id: "feature.apiKey.created.keyLabel", defaultMessage: "the API key" })}
          />
          <div className={dialogActionsClass}>
            <Button type="button" size="xs" onClick={close}>
              {formatMessage({ id: "feature.apiKey.created.done", defaultMessage: "I've saved it" })}
            </Button>
          </div>
        </div>
      </Modal>
    );
  }

  return (
    <Modal
      title={formatMessage({ id: "feature.apiKey.createDialog.title", defaultMessage: "Create an API key" })}
      onClose={close}
    >
      <form className="flex flex-col gap-5" onSubmit={onSubmit} noValidate>
        <FieldGroup>
          <FormField
            id="api-key-name"
            label={formatMessage({ id: "feature.apiKey.columns.name", defaultMessage: "Name" })}
            hint={formatMessage({
              id: "feature.apiKey.createDialog.nameHint",
              defaultMessage: "What will use it. Example: Home server.",
            })}
            error={errors.name}
          >
            <Input id="api-key-name" name="name" required maxLength={apiKeyCreateNameMax} autoComplete="off" />
          </FormField>
          <div>
            <FormField
              id="api-key-expires-in"
              label={formatMessage({ id: "feature.apiKey.columns.expires", defaultMessage: "Expires" })}
              error={errors.expires_in}
            >
              <FormSelect
                id="api-key-expires-in"
                name="expires_in"
                value={expiresIn}
                onValueChange={(value) => setExpiresIn(ExpiresInEnum.parse(value))}
                items={[
                  {
                    value: "24h",
                    label: formatMessage({ id: "feature.apiKey.createDialog.in24h", defaultMessage: "In 24 hours" }),
                  },
                  {
                    value: "7d",
                    label: formatMessage({ id: "feature.apiKey.createDialog.in7d", defaultMessage: "In 7 days" }),
                  },
                  {
                    value: "30d",
                    label: formatMessage({ id: "feature.apiKey.createDialog.in30d", defaultMessage: "In 30 days" }),
                  },
                  {
                    value: "never",
                    label: formatMessage({ id: "feature.apiKey.noExpiration", defaultMessage: "No expiration" }),
                  },
                ]}
              />
            </FormField>
            {/* Always there, so a screen reader hears the warning when it appears. */}
            <div role="status">
              {expiresIn === "never" ? (
                // oxlint-disable-next-line jsx-a11y/aria-role -- `undefined` drops the role: the status around it has one.
                <Alert role={undefined} variant="warning" className="mt-3">
                  <RiErrorWarningLine aria-hidden />
                  <AlertTitle>
                    {formatMessage({
                      id: "feature.apiKey.createDialog.riskTitle",
                      defaultMessage: "A key without an expiry date is risky",
                    })}
                  </AlertTitle>
                  <AlertDescription>
                    {formatMessage({
                      id: "feature.apiKey.createDialog.riskDescription",
                      defaultMessage:
                        "If it leaks, anyone can use your account until you notice and revoke it. Choose an expiry whenever you can.",
                    })}
                  </AlertDescription>
                </Alert>
              ) : null}
            </div>
          </div>
        </FieldGroup>
        {create.error ? (
          <ErrorCopy>
            {withReason(
              formatMessage({
                id: "feature.apiKey.createDialog.error",
                defaultMessage: "The key was not created. Try again.",
              }),
              create.error,
            )}
          </ErrorCopy>
        ) : null}
        <div className={dialogActionsClass}>
          <Button type="button" variant="secondary" size="xs" onClick={close} disabled={create.isPending}>
            {formatMessage({ id: "feature.apiKey.createDialog.cancel", defaultMessage: "Cancel" })}
          </Button>
          <Button type="submit" size="xs" disabled={create.isPending}>
            {create.isPending
              ? formatMessage({ id: "feature.apiKey.createDialog.creating", defaultMessage: "Creating key" })
              : formatMessage({ id: "feature.apiKey.create", defaultMessage: "Create key" })}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
