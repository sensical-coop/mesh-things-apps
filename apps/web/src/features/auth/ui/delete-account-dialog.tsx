import { Button } from "@mtt/ui/vendor/boardui/base/buttons/button";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { ErrorCopy } from "@/components/error-copy";
import { Modal } from "@/components/modal";
import { authRepository } from "@/features/auth/repository";
import { dialogActionsClass } from "@/lib/dialog-actions";

export function DeleteAccountDialog({
  open,
  onClose,
  onDeleted,
}: {
  open: boolean;
  onClose: () => void;
  onDeleted: () => void | Promise<void>;
}): ReactElement {
  const { formatMessage } = useIntl();
  const queryClient = useQueryClient();
  const destroy = useMutation({
    ...authRepository.destroy(),
    onSuccess: async () => {
      queryClient.clear();
      onClose();
      await onDeleted();
    },
  });

  // The dialog stays mounted, so a past error must not greet the next opening.
  function close() {
    destroy.reset();
    onClose();
  }

  return (
    <Modal
      open={open}
      title={formatMessage({ id: "feature.auth.deleteAccountDialog.title", defaultMessage: "Delete account" })}
      description={formatMessage({
        id: "feature.auth.deleteAccountDialog.description",
        defaultMessage: "This deletes your account along with everything you own in Mesh Things. This can't be undone.",
      })}
      onClose={close}
    >
      <div className="flex flex-col gap-5">
        {destroy.error ? (
          <ErrorCopy>
            {formatMessage({
              id: "feature.auth.deleteAccountDialog.error",
              defaultMessage: "The account was not deleted. Try again.",
            })}
          </ErrorCopy>
        ) : null}
        <div className={dialogActionsClass}>
          <Button type="button" variant="secondary" size="xs" onClick={close}>
            {formatMessage({ id: "feature.auth.deleteAccountDialog.cancel", defaultMessage: "Cancel" })}
          </Button>
          <Button
            type="button"
            variant="danger"
            size="xs"
            disabled={destroy.isPending}
            onClick={() => destroy.mutate()}
          >
            {destroy.isPending
              ? formatMessage({ id: "feature.auth.deleteAccountDialog.deleting", defaultMessage: "Deleting" })
              : formatMessage({ id: "feature.auth.deleteAccountDialog.confirm", defaultMessage: "Delete account" })}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
