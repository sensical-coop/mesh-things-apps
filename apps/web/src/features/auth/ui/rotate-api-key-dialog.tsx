import { Button } from "@mtt/ui/vendor/boardui/base/buttons/button";
import { useMutation } from "@tanstack/react-query";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { CodeBlock } from "@/components/code-block";
import { ErrorCopy } from "@/components/error-copy";
import { Modal } from "@/components/modal";
import { authRepository } from "@/features/auth/repository";
import { dialogActionsClass } from "@/lib/dialog-actions";

/** The previous key stops working straight away. */
export function RotateApiKeyDialog({ onClose }: { onClose: () => void }): ReactElement {
  const { formatMessage } = useIntl();
  const rotate = useMutation(authRepository.rotateKey());
  const apiKey = rotate.data?.api_key;

  // The new key exists only in this dialog, so it can't be dismissed before it arrives.
  function close() {
    if (!rotate.isPending) {
      onClose();
    }
  }

  return (
    <Modal
      size={apiKey ? "wide" : "default"}
      title={
        apiKey
          ? formatMessage({ id: "feature.auth.rotateKey.shownTitle", defaultMessage: "Your new API key" })
          : formatMessage({ id: "feature.auth.rotateKey.title", defaultMessage: "Generate a new API key" })
      }
      description={
        apiKey
          ? formatMessage({
              id: "feature.auth.rotateKey.shownDescription",
              defaultMessage: "Copy it now and keep it somewhere safe: it isn't shown again.",
            })
          : formatMessage({
              id: "feature.auth.rotateKey.description",
              defaultMessage:
                "Any service using your current key will stop working until you update it with the new key.",
            })
      }
      onClose={close}
    >
      {apiKey ? (
        <div className="flex min-w-0 flex-col gap-5">
          <CodeBlock
            code={apiKey}
            label={formatMessage({ id: "feature.auth.rotateKey.keyLabel", defaultMessage: "the API key" })}
          />
          <div className={dialogActionsClass}>
            <Button type="button" size="xs" onClick={close}>
              {formatMessage({ id: "feature.auth.rotateKey.done", defaultMessage: "I've saved it" })}
            </Button>
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-5">
          {rotate.error ? (
            <ErrorCopy>
              {formatMessage({
                id: "feature.auth.rotateKey.error",
                defaultMessage: "No new key was generated. The current one still works. Try again.",
              })}
            </ErrorCopy>
          ) : null}
          <div className={dialogActionsClass}>
            <Button type="button" variant="secondary" size="xs" onClick={close} disabled={rotate.isPending}>
              {formatMessage({ id: "feature.auth.rotateKey.cancel", defaultMessage: "Cancel" })}
            </Button>
            <Button type="button" size="xs" disabled={rotate.isPending} onClick={() => rotate.mutate()}>
              {rotate.isPending
                ? formatMessage({ id: "feature.auth.rotateKey.generating", defaultMessage: "Generating" })
                : formatMessage({ id: "feature.auth.rotateKey.confirm", defaultMessage: "Generate new key" })}
            </Button>
          </div>
        </div>
      )}
    </Modal>
  );
}
