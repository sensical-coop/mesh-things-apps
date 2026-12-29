import type { PostprocessingBlueprint } from "@mtt/contracts";
import { Button } from "@mtt/ui/vendor/boardui/base/buttons/button";
import { useMutation } from "@tanstack/react-query";
import type { FormEvent, ReactElement } from "react";
import { useIntl } from "react-intl";
import { ErrorCopy } from "@/components/error-copy";
import { Modal } from "@/components/modal";
import { blueprintMeta, nameFieldError } from "@/features/blueprint/model";
import { blueprintRepository } from "@/features/blueprint/repository";
import { BlueprintMetaFields } from "@/features/blueprint/ui/blueprint-meta-fields";
import { withReason } from "@/lib/api-errors";
import { dialogActionsClass } from "@/lib/dialog-actions";

export type BlueprintDetailsDialogProps = {
  blueprint: PostprocessingBlueprint;
  onClose: () => void;
};

/** Name, description and visibility: the only things a blueprint changes in place. */
export function BlueprintDetailsDialog({ blueprint, onClose }: BlueprintDetailsDialogProps): ReactElement {
  const { formatMessage } = useIntl();
  const update = useMutation({ ...blueprintRepository.update(), onSuccess: onClose });
  const nameError = update.error ? nameFieldError(update.error, formatMessage) : undefined;

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    update.mutate({ blueprintId: blueprint.id, data: blueprintMeta(new FormData(event.currentTarget)) });
  }

  return (
    <Modal
      title={formatMessage({ id: "feature.blueprint.detailsDialog.title", defaultMessage: "Edit blueprint" })}
      description={formatMessage({
        id: "feature.blueprint.detailsDialog.description",
        defaultMessage: "To change inputs or steps, add a version instead.",
      })}
      onClose={onClose}
    >
      <form className="flex flex-col gap-5" onSubmit={onSubmit}>
        <BlueprintMetaFields idPrefix="blueprint-edit" blueprint={blueprint} nameError={nameError} />
        {update.error && !nameError ? (
          <ErrorCopy>
            {withReason(
              formatMessage({
                id: "feature.blueprint.detailsDialog.failed",
                defaultMessage: "The blueprint was not saved.",
              }),
              update.error,
            )}
          </ErrorCopy>
        ) : null}
        <div className={dialogActionsClass}>
          <Button type="button" variant="secondary" size="xs" onClick={onClose}>
            {formatMessage({ id: "feature.blueprint.dialog.cancel", defaultMessage: "Cancel" })}
          </Button>
          <Button type="submit" size="xs" disabled={update.isPending}>
            {update.isPending
              ? formatMessage({ id: "feature.blueprint.dialog.saving", defaultMessage: "Saving" })
              : formatMessage({ id: "feature.blueprint.detailsDialog.save", defaultMessage: "Save blueprint" })}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
