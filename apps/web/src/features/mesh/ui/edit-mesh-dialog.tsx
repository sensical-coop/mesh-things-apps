import { MeshUpdate } from "@mtt/contracts";
import type { Mesh } from "@mtt/contracts";
import { TermsStanding } from "@mtt/domain/terms/status";
import { termsStanding } from "@mtt/domain/terms/Terms";
import { Button } from "@mtt/ui/vendor/boardui/base/buttons/button";
import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import type { FormEvent, ReactElement } from "react";
import { useIntl } from "react-intl";
import { ErrorCopy } from "@/components/error-copy";
import { FormCheckbox } from "@/components/form/form-checkbox";
import { Modal } from "@/components/modal";
import { useMe } from "@/features/auth/use-me";
import { meshSourceItems, meshTitle, sourceIdFromSelect, sourceSelectValue } from "@/features/mesh/model";
import { meshRepository } from "@/features/mesh/repository";
import { MeshFormFields, useMeshFormState } from "@/features/mesh/ui/mesh-form-fields";
import { useTermsGate } from "@/features/mesh/use-terms-gate";
import { useSourcesQuery } from "@/features/source/queries";
import { useMeshTermsQuery } from "@/features/terms/queries";
import { useTermsEnforced } from "@/features/terms/use-terms-enforced";
import { issueErrors, readApiError, withReason } from "@/lib/api-errors";
import { dialogActionsClass } from "@/lib/dialog-actions";

export type EditMeshDialogProps = {
  mesh: Pick<
    Mesh,
    | "id"
    | "label"
    | "channel_id"
    | "is_public"
    | "owner_id"
    | "source_id"
    | "discover_gateways"
    | "protocol"
    | "psk_b64"
    | "terms_accepted_version"
    | "terms_expires_at"
  >;
  open: boolean;
  onClose: () => void;
};

export function EditMeshDialog({ mesh, open, onClose }: EditMeshDialogProps): ReactElement {
  const { formatMessage } = useIntl();
  return (
    <Modal
      open={open}
      title={formatMessage(
        { id: "feature.mesh.editDialog.title", defaultMessage: "Edit {mesh}" },
        { mesh: meshTitle(mesh) },
      )}
      onClose={onClose}
    >
      <EditMeshForm mesh={mesh} onClose={onClose} />
    </Modal>
  );
}

// The modal unmounts its content when closed, so each opening starts from the mesh as saved now.
function EditMeshForm({ mesh, onClose }: Omit<EditMeshDialogProps, "open">): ReactElement {
  const { formatMessage } = useIntl();
  const { isOperator, me } = useMe();
  // The API shows and accepts a source only from the mesh's owner, and only
  // operators have sources to pick; `/sources` lists just the caller's own.
  const canPickSource = isOperator && mesh.owner_id === me?.id;
  const sources = useSourcesQuery(canPickSource);
  const currentSource = mesh.source_id ?? null;
  const sourceItems = [
    ...meshSourceItems(sources.data ?? [], formatMessage),
    // Keep a current source the list doesn't include, so resending it stays valid.
    ...(currentSource && sources.data && !sources.data.some((source) => source.id === currentSource)
      ? [
          {
            label: formatMessage({ id: "feature.mesh.editDialog.currentSource", defaultMessage: "Current source" }),
            value: currentSource,
          },
        ]
      : []),
  ];
  const [errors, setErrors] = useState<Record<string, string>>({});
  const form = useMeshFormState(mesh, isOperator);
  const update = useMutation({
    ...meshRepository.update(),
    onSuccess: onClose,
    onError: (error) => setErrors(readApiError(error).fields),
  });
  const updateStatus = update.error ? readApiError(update.error).status : undefined;
  // Moving onto the default broker needs the mesh terms, unless the mesh holds a current acceptance.
  const enforced = useTermsEnforced();
  const meshTerms = useMeshTermsQuery(enforced === true && canPickSource && currentSource !== null);
  const standing = termsStanding({
    acceptedVersion: mesh.terms_accepted_version ?? null,
    expiresAt: mesh.terms_expires_at ?? null,
    pausedAt: null,
    currentVersion: meshTerms.data?.version,
    now: new Date(),
  });
  const termsCurrent = standing === TermsStanding.Ok || standing === TermsStanding.Expiring;
  const terms = useTermsGate<MeshUpdate>(
    formatMessage({ id: "feature.mesh.editDialog.acceptTermsAndSave", defaultMessage: "Accept and save" }),
    (data) => update.mutate({ meshId: mesh.id, data }),
  );

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const label = String(fields.get("label") ?? "").trim();
    const psk = String(fields.get("psk_b64") ?? "");
    const discover = fields.get("discover_gateways") === "on";
    const picked = fields.get("source_id");
    const sourceId = typeof picked === "string" ? sourceIdFromSelect(picked) : currentSource;
    if (form.discoveryBlocked) {
      return;
    }
    const parsed = MeshUpdate.safeParse({
      label: label === "" ? null : label,
      channel_id: String(fields.get("channel_id") ?? "").trim(),
      is_public: fields.get("is_public") === "on",
      // Only sent when the owner typed a new one: the field starts blank (PSKs aren't echoed
      // back), and MeshUpdate treats an absent key as "leave unchanged".
      ...(psk !== "" ? { psk_b64: psk } : {}),
      // Sent only on a change, so saving other fields isn't refused over a default PSK.
      ...(discover !== (mesh.discover_gateways ?? false) ? { discover_gateways: discover } : {}),
      // Only a change redistributes the mesh to its gateways.
      ...(form.protocol !== null && form.protocol !== mesh.protocol ? { protocol: form.protocol } : {}),
      // Only a change moves the gateways, so an unchanged source isn't resent.
      ...(canPickSource && sourceId !== currentSource ? { source_id: sourceId } : {}),
    });
    if (!parsed.success) {
      setErrors(issueErrors(parsed.error.issues));
      return;
    }
    setErrors({});
    if (currentSource !== null && parsed.data.source_id === null && enforced !== false && !termsCurrent) {
      terms.hold(parsed.data);
      return;
    }
    update.mutate({ meshId: mesh.id, data: parsed.data });
  }

  return (
    <>
      <form className="flex flex-col gap-5" onSubmit={onSubmit}>
        <MeshFormFields
          mesh={mesh}
          form={form}
          errors={errors}
          afterKey={
            <div className="flex flex-col gap-1">
              <FormCheckbox
                id="mesh-edit-public"
                name="is_public"
                label={formatMessage({
                  id: "feature.mesh.editDialog.public",
                  defaultMessage: "Make this mesh public",
                })}
                hint={`${formatMessage({
                  id: "feature.mesh.editDialog.publicHint",
                  defaultMessage: "Public meshes have public devices and readings.",
                })} ${formatMessage({
                  id: "feature.mesh.editDialog.publicNote",
                  defaultMessage: "The channel key stays private, and only the owner can change the mesh.",
                })}`}
                defaultChecked={mesh.is_public ?? false}
              />
            </div>
          }
          source={
            canPickSource
              ? {
                  items: sourceItems,
                  defaultValue: sourceSelectValue(currentSource),
                  loading: sources.isPending,
                  hint: currentSource
                    ? formatMessage({
                        id: "feature.mesh.editDialog.sourceLeaveHint",
                        defaultMessage:
                          "Gateways are read only through the chosen broker. Moving this mesh off its source deletes the readings it stored from there after a grace period, so export them first if you need them.",
                      })
                    : undefined,
                }
              : null
          }
        />
        {update.error ? (
          <ErrorCopy>
            {updateStatus === 502
              ? formatMessage({
                  id: "feature.mesh.editDialog.bridgeFailed",
                  defaultMessage: "The gateways could not be moved to the new source. Nothing changed. Try again.",
                })
              : withReason(
                  formatMessage({
                    id: "feature.mesh.editDialog.error",
                    defaultMessage: "The mesh was not updated. Check the fields and try again.",
                  }),
                  update.error,
                )}
          </ErrorCopy>
        ) : null}
        <div className={dialogActionsClass}>
          <Button type="button" variant="secondary" size="xs" onClick={onClose}>
            {formatMessage({ id: "feature.mesh.form.cancel", defaultMessage: "Cancel" })}
          </Button>
          <Button type="submit" size="xs" disabled={update.isPending || form.discoveryBlocked}>
            {update.isPending
              ? formatMessage({ id: "feature.mesh.editDialog.saving", defaultMessage: "Saving" })
              : formatMessage({ id: "feature.mesh.editDialog.save", defaultMessage: "Save mesh" })}
          </Button>
        </div>
      </form>
      {terms.dialog}
    </>
  );
}
