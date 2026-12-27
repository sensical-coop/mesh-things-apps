import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { authRepository } from "@/features/auth/repository";

export function DeleteAccountDialog({
  onClose,
  onDeleted,
}: {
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

  return (
    <ConfirmDialog
      title={formatMessage({ id: "feature.auth.deleteAccountDialog.title", defaultMessage: "Delete account" })}
      description={formatMessage({
        id: "feature.auth.deleteAccountDialog.description",
        defaultMessage: "This deletes your account along with everything you own in Mesh Things. This can't be undone.",
      })}
      confirmLabel={formatMessage({
        id: "feature.auth.deleteAccountDialog.confirm",
        defaultMessage: "Delete account",
      })}
      pendingLabel={formatMessage({ id: "feature.auth.deleteAccountDialog.deleting", defaultMessage: "Deleting" })}
      danger
      pending={destroy.isPending}
      error={
        destroy.error
          ? formatMessage({
              id: "feature.auth.deleteAccountDialog.error",
              defaultMessage: "The account was not deleted. Try again.",
            })
          : null
      }
      onConfirm={() => destroy.mutate()}
      onClose={onClose}
    />
  );
}
