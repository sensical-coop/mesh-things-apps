import type { PostprocessingBlueprint } from "@mtt/contracts";
import { Button } from "@mtt/ui/vendor/boardui/base/buttons/button";
import { useMutation } from "@tanstack/react-query";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { ErrorCopy } from "@/components/error-copy";
import { Modal } from "@/components/modal";
import { blueprintRepository } from "@/features/blueprint/repository";
import { readApiError, withReason } from "@/lib/api-errors";
import { dialogActionsClass } from "@/lib/dialog-actions";

export type DeleteBlueprintDialogProps = {
  blueprint: PostprocessingBlueprint | null;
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

  function close() {
    destroy.reset();
    onClose();
  }

  return (
    <Modal
      open={blueprint !== null}
      title={formatMessage({ id: "feature.blueprint.deleteDialog.title", defaultMessage: "Delete blueprint" })}
      description={
        blueprint
          ? formatMessage(
              {
                id: "feature.blueprint.deleteDialog.description",
                defaultMessage: "This deletes {name} and all its versions. This can't be undone.",
              },
              { name: blueprint.name },
            )
          : ""
      }
      onClose={close}
    >
      <div className="flex flex-col gap-5">
        {destroy.error ? (
          <ErrorCopy>
            {inUse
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
                )}
          </ErrorCopy>
        ) : null}
        <div className={dialogActionsClass}>
          <Button type="button" variant="secondary" size="xs" onClick={close}>
            {formatMessage({ id: "feature.blueprint.dialog.cancel", defaultMessage: "Cancel" })}
          </Button>
          <Button
            type="button"
            variant="danger"
            size="xs"
            disabled={destroy.isPending || inUse || !blueprint}
            onClick={() => blueprint && destroy.mutate({ blueprintId: blueprint.id })}
          >
            {destroy.isPending
              ? formatMessage({ id: "feature.blueprint.deleteDialog.deleting", defaultMessage: "Deleting" })
              : formatMessage({ id: "feature.blueprint.deleteDialog.confirm", defaultMessage: "Delete blueprint" })}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
