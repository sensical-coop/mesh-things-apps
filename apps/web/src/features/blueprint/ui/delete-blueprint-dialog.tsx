import type { PostprocessingBlueprint } from "@mtt/contracts";
import { useMutation } from "@tanstack/react-query";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { blueprintRepository } from "@/features/blueprint/repository";
import { readApiError, withReason } from "@/lib/api-errors";

export type DeleteBlueprintDialogProps = {
  blueprint: PostprocessingBlueprint;
  onClose: () => void;
  onDeleted?: () => void | Promise<void>;
};

export function DeleteBlueprintDialog({ blueprint, onClose, onDeleted }: DeleteBlueprintDialogProps): ReactElement {
  const { formatMessage } = useIntl();
  const destroy = useMutation({
    ...blueprintRepository.destroy(),
    // Awaited, so the page has left the deleted blueprint before the cache refetches every query.
    onSuccess: async () => {
      onClose();
      await onDeleted?.();
    },
  });
  const inUse = destroy.error ? readApiError(destroy.error).status === 409 : false;

  return (
    <ConfirmDialog
      title={formatMessage({ id: "feature.blueprint.deleteDialog.title", defaultMessage: "Delete blueprint" })}
      description={formatMessage(
        {
          id: "feature.blueprint.deleteDialog.description",
          defaultMessage: "This deletes {name} and all its versions. This can't be undone.",
        },
        { name: blueprint.name },
      )}
      confirmLabel={formatMessage({
        id: "feature.blueprint.deleteDialog.confirm",
        defaultMessage: "Delete blueprint",
      })}
      pendingLabel={formatMessage({ id: "feature.blueprint.deleteDialog.deleting", defaultMessage: "Deleting" })}
      danger
      pending={destroy.isPending}
      disabled={inUse}
      error={
        destroy.error
          ? inUse
            ? formatMessage({
                id: "feature.blueprint.deleteDialog.inUse",
                defaultMessage: "Devices still run a version of this blueprint. Detach it from them first.",
              })
            : withReason(
                formatMessage({
                  id: "feature.blueprint.deleteDialog.failed",
                  defaultMessage: "The blueprint was not deleted.",
                }),
                destroy.error,
              )
          : null
      }
      onConfirm={() => destroy.mutate({ blueprintId: blueprint.id })}
      onClose={onClose}
    />
  );
}
