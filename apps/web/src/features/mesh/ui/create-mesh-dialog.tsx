import { MeshCreateRequest } from "@mtt/contracts";
import { Button } from "@mtt/ui/vendor/boardui/base/buttons/button";
import { useMutation } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import type { FormEvent, ReactElement } from "react";
import { useIntl } from "react-intl";
import { ErrorCopy } from "@/components/error-copy";
import { Modal } from "@/components/modal";
import { useMe } from "@/features/auth/use-me";
import { meshSourceItems, sourceIdFromSelect, sourceSelectValue } from "@/features/mesh/model";
import { meshRepository } from "@/features/mesh/repository";
import { MeshFormFields, useMeshFormState } from "@/features/mesh/ui/mesh-form-fields";
import { useTermsGate } from "@/features/mesh/use-terms-gate";
import { useSourcesQuery } from "@/features/source/queries";
import { termsFields } from "@/features/terms/model";
import type { TermsAcceptance } from "@/features/terms/model";
import { useTermsEnforced } from "@/features/terms/use-terms-enforced";
import { withReason, issueErrors, readApiError } from "@/lib/api-errors";
import { dialogActionsClass } from "@/lib/dialog-actions";
import { routes } from "@/router";

/** How "Create mesh" was started: the traffic's origin, and the mesh terms if it's the default broker. */
export type CreateMeshStart = { sourceId: string | null; termsAcceptance: TermsAcceptance | null };

export type CreateMeshDialogProps = {
  /** Open while set. */
  start: CreateMeshStart | null;
  onClose: () => void;
};

export function CreateMeshDialog({ start, onClose }: CreateMeshDialogProps): ReactElement {
  const { formatMessage } = useIntl();
  return (
    <Modal
      open={start !== null}
      title={formatMessage({ id: "page.meshes.list.createDialog.title", defaultMessage: "Create mesh" })}
      onClose={onClose}
    >
      <CreateMeshForm start={start} onClose={onClose} />
    </Modal>
  );
}

// The modal unmounts its content when closed, so each opening starts from an empty form.
function CreateMeshForm({ start, onClose }: CreateMeshDialogProps): ReactElement {
  const { formatMessage } = useIntl();
  const navigate = useNavigate();
  const { isOperator } = useMe();
  const termsEnforced = useTermsEnforced() !== false;
  const termsAcceptance = start?.termsAcceptance ?? null;
  const [errors, setErrors] = useState<Record<string, string>>({});
  // Only operators have sources to offer; everyone else's meshes use the default broker.
  const sources = useSourcesQuery(isOperator);
  const form = useMeshFormState(undefined, isOperator);
  const create = useMutation({
    ...meshRepository.create(),
    onSuccess: (mesh) => {
      onClose();
      void navigate({ to: routes.mesh, params: { meshId: mesh.id } });
    },
    onError: (error) => setErrors(readApiError(error).fields),
  });
  // Switching to the default broker in the form, after starting from a source, asks for the terms on save.
  const terms = useTermsGate<MeshCreateRequest>(
    formatMessage({ id: "page.meshes.list.createDialog.acceptAndCreate", defaultMessage: "Accept and create" }),
    (data) => create.mutate({ data }),
  );

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const label = String(fields.get("label") ?? "").trim();
    const picked = fields.get("source_id");
    const sourceId = typeof picked === "string" ? sourceIdFromSelect(picked) : null;
    if (form.discoveryBlocked) {
      return;
    }
    const parsed = MeshCreateRequest.safeParse({
      channel_id: String(fields.get("channel_id") ?? "").trim(),
      psk_b64: String(fields.get("psk_b64") ?? ""),
      label: label === "" ? null : label,
      discover_gateways: fields.get("discover_gateways") === "on",
      ...(form.protocol !== null ? { protocol: form.protocol } : {}),
      ...(sourceId !== null ? { source_id: sourceId } : {}),
      // Required on the default broker; a mesh on a source is covered by the source's terms.
      ...(sourceId === null && termsAcceptance ? termsFields(termsAcceptance) : {}),
    });
    if (!parsed.success) {
      setErrors(issueErrors(parsed.error.issues));
      return;
    }
    setErrors({});
    if (termsEnforced && sourceId === null && !termsAcceptance) {
      terms.hold(parsed.data);
      return;
    }
    create.mutate({ data: parsed.data });
  }

  return (
    <>
      <form className="flex flex-col gap-5" onSubmit={onSubmit}>
        <MeshFormFields
          form={form}
          errors={errors}
          source={
            isOperator
              ? {
                  items: meshSourceItems(sources.data ?? [], formatMessage),
                  defaultValue: sourceSelectValue(start?.sourceId),
                  hint: formatMessage({
                    id: "page.meshes.list.createDialog.sourceHint",
                    defaultMessage: "Leave on the default broker unless this mesh is bridged from another broker.",
                  }),
                }
              : null
          }
        />
        {create.error ? (
          <ErrorCopy>
            {withReason(
              formatMessage({
                id: "page.meshes.list.createDialog.error",
                defaultMessage: "The mesh was not created. Check the fields and try again.",
              }),
              create.error,
            )}
            {errors.terms_version
              ? ` ${formatMessage({
                  id: "page.meshes.list.createDialog.termsChanged",
                  defaultMessage: "The mesh terms changed. Close this dialog and accept the current terms.",
                })}`
              : ""}
          </ErrorCopy>
        ) : null}
        <div className={dialogActionsClass}>
          <Button type="button" variant="secondary" size="xs" onClick={onClose}>
            {formatMessage({ id: "feature.mesh.form.cancel", defaultMessage: "Cancel" })}
          </Button>
          <Button type="submit" size="xs" disabled={create.isPending || form.discoveryBlocked}>
            {create.isPending
              ? formatMessage({ id: "page.meshes.list.createDialog.creating", defaultMessage: "Creating mesh" })
              : formatMessage({ id: "page.meshes.list.createDialog.title", defaultMessage: "Create mesh" })}
          </Button>
        </div>
      </form>
      {terms.dialog}
    </>
  );
}
