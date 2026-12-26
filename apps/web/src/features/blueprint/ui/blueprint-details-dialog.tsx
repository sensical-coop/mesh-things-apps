import type { PostprocessingBlueprint } from "@mtt/contracts";
import { Button } from "@mtt/ui/vendor/boardui/base/buttons/button";
import { FieldGroup } from "@mtt/ui/vendor/shadcn/field";
import { Input } from "@mtt/ui/vendor/shadcn/input";
import { Textarea } from "@mtt/ui/vendor/shadcn/textarea";
import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import type { FormEvent, ReactElement } from "react";
import { useIntl } from "react-intl";
import { ErrorCopy } from "@/components/error-copy";
import { FormCheckbox } from "@/components/form/form-checkbox";
import { FormField } from "@/components/form/form-field";
import { Modal } from "@/components/modal";
import { blueprintRepository } from "@/features/blueprint/repository";
import { formLevelMessage, readApiError } from "@/lib/api-errors";
import { dialogActionsClass } from "@/lib/dialog-actions";

export type BlueprintDetailsDialogProps = {
  blueprint: PostprocessingBlueprint | null;
  onClose: () => void;
};

/** Name, description and visibility: the only things a blueprint changes in place. */
export function BlueprintDetailsDialog({ blueprint, onClose }: BlueprintDetailsDialogProps): ReactElement {
  const { formatMessage } = useIntl();
  const [nameError, setNameError] = useState<string | undefined>();
  const update = useMutation({
    ...blueprintRepository.update(),
    onSuccess: () => {
      onClose();
    },
    onError: (error) => {
      const { status, fields } = readApiError(error);
      setNameError(
        status === 409
          ? formatMessage({
              id: "feature.blueprint.dialog.nameTaken",
              defaultMessage: "You already have a blueprint with this name.",
            })
          : fields.name,
      );
    },
  });

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!blueprint) {
      return;
    }
    const form = new FormData(event.currentTarget);
    setNameError(undefined);
    update.mutate({
      blueprintId: blueprint.id,
      data: {
        name: String(form.get("name") ?? "").trim(),
        description: String(form.get("description") ?? "").trim() || null,
        is_public: form.get("is_public") === "on",
      },
    });
  }

  // The dialog stays mounted, so a past error must not greet the next opening.
  function close() {
    setNameError(undefined);
    update.reset();
    onClose();
  }

  return (
    <Modal
      open={blueprint !== null}
      title={formatMessage({ id: "feature.blueprint.detailsDialog.title", defaultMessage: "Edit blueprint" })}
      description={formatMessage({
        id: "feature.blueprint.detailsDialog.description",
        defaultMessage: "To change inputs or steps, add a version instead.",
      })}
      onClose={close}
    >
      {blueprint ? (
        <form key={blueprint.id} className="flex flex-col gap-5" onSubmit={onSubmit}>
          <FieldGroup>
            <FormField
              id="blueprint-edit-name"
              label={formatMessage({ id: "feature.blueprint.dialog.name", defaultMessage: "Name" })}
              error={nameError}
            >
              <Input id="blueprint-edit-name" name="name" required autoComplete="off" defaultValue={blueprint.name} />
            </FormField>
            <FormField
              id="blueprint-edit-description"
              label={formatMessage({ id: "feature.blueprint.dialog.description", defaultMessage: "Description" })}
            >
              <Textarea id="blueprint-edit-description" name="description" defaultValue={blueprint.description ?? ""} />
            </FormField>
            <FormCheckbox
              id="blueprint-edit-public"
              name="is_public"
              defaultChecked={blueprint.is_public}
              label={formatMessage({
                id: "feature.blueprint.dialog.public",
                defaultMessage: "Public: anyone can attach this blueprint to their devices",
              })}
            />
          </FieldGroup>
          {update.error && !nameError ? (
            <ErrorCopy>
              {formatMessage({
                id: "feature.blueprint.detailsDialog.failed",
                defaultMessage: "The blueprint was not saved.",
              })}
              {formLevelMessage(update.error) ? ` ${formLevelMessage(update.error)}` : ""}
            </ErrorCopy>
          ) : null}
          <div className={dialogActionsClass}>
            <Button type="button" variant="secondary" size="xs" onClick={close}>
              {formatMessage({ id: "feature.blueprint.dialog.cancel", defaultMessage: "Cancel" })}
            </Button>
            <Button type="submit" size="xs" disabled={update.isPending}>
              {update.isPending
                ? formatMessage({ id: "feature.blueprint.dialog.saving", defaultMessage: "Saving" })
                : formatMessage({ id: "feature.blueprint.detailsDialog.save", defaultMessage: "Save blueprint" })}
            </Button>
          </div>
        </form>
      ) : null}
    </Modal>
  );
}
