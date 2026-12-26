import type { SourceRead } from "@mtt/contracts";
import { Button } from "@mtt/ui/vendor/boardui/base/buttons/button";
import { Link } from "@tanstack/react-router";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { ErrorCopy } from "@/components/error-copy";
import { Modal } from "@/components/modal";
import { StatusCopy } from "@/components/status-copy";
import { meshTitle } from "@/features/mesh/model";
import { useMeshesQuery } from "@/features/mesh/queries";
import { sourceTitle } from "@/features/source/model";
import { useDeleteSource } from "@/features/source/use-delete-source";
import { readApiError } from "@/lib/api-errors";
import { dialogActionsClass } from "@/lib/dialog-actions";
import { routes } from "@/router";

export type DeleteSourceDialogProps = {
  source: Pick<SourceRead, "id" | "label" | "server" | "topic"> | null;
  onClose: () => void;
};

export function DeleteSourceDialog({ source, onClose }: DeleteSourceDialogProps): ReactElement {
  const { formatMessage } = useIntl();
  // The API refuses to delete a source that meshes use, so list them up front.
  const attached = useMeshesQuery({ source_id: source?.id ?? "" }, source !== null);
  const attachedMeshes = attached.data ?? [];
  const destroy = useDeleteSource();
  const remove = (sourceId: string) =>
    destroy.mutate(
      { sourceId },
      {
        onSuccess: onClose,
        // A mesh attached since the dialog opened: show it in the list.
        onError: (error) => {
          if (readApiError(error).status === 409) {
            void attached.refetch();
          }
        },
      },
    );
  const status = destroy.error ? readApiError(destroy.error).status : undefined;
  const blocked = attached.isPending || attachedMeshes.length > 0;

  // The dialog stays mounted, so a past error must not greet the next opening.
  function close() {
    destroy.reset();
    onClose();
  }

  return (
    <Modal
      open={source !== null}
      title={formatMessage({ id: "feature.source.deleteDialog.title", defaultMessage: "Delete source" })}
      description={
        source
          ? formatMessage(
              {
                id: "feature.source.deleteDialog.description",
                defaultMessage: "This stops bridging {source} into this instance. This can't be undone.",
              },
              { source: sourceTitle(source) },
            )
          : ""
      }
      onClose={close}
    >
      <div className="flex flex-col gap-5">
        {attachedMeshes.length > 0 ? (
          <div className="flex flex-col gap-2">
            <StatusCopy>
              {formatMessage(
                {
                  id: "feature.source.deleteDialog.attached",
                  defaultMessage:
                    "{count, plural, one {This mesh uses the source.} other {These # meshes use the source.}} Open each one, set its source back to Default broker (or delete it), then delete the source.",
                },
                { count: attachedMeshes.length },
              )}
            </StatusCopy>
            <ul className="flex flex-col gap-1">
              {attachedMeshes.map((mesh) => (
                <li key={mesh.id}>
                  <Link
                    to={routes.mesh}
                    params={{ meshId: mesh.id }}
                    className="text-body-medium text-text-primary underline underline-offset-2"
                  >
                    {meshTitle(mesh)}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
        {destroy.error ? (
          <ErrorCopy>
            {status === 409
              ? formatMessage({
                  id: "feature.source.deleteDialog.inUse",
                  defaultMessage: "Meshes still use this source. Move them to another source or delete them first.",
                })
              : status === 502
                ? formatMessage({
                    id: "feature.source.deleteDialog.bridgeFailed",
                    defaultMessage: "The bridge could not be removed, so the source was kept. Try again.",
                  })
                : formatMessage({
                    id: "feature.source.deleteDialog.error",
                    defaultMessage: "The source was not deleted. Try again.",
                  })}
          </ErrorCopy>
        ) : null}
        <div className={dialogActionsClass}>
          <Button type="button" variant="secondary" size="xs" onClick={close}>
            {formatMessage({ id: "feature.source.deleteDialog.cancel", defaultMessage: "Cancel" })}
          </Button>
          <Button
            type="button"
            variant="danger"
            size="xs"
            disabled={destroy.isPending || blocked}
            onClick={() => source && remove(source.id)}
          >
            {destroy.isPending
              ? formatMessage({ id: "feature.source.deleteDialog.deleting", defaultMessage: "Deleting" })
              : formatMessage({ id: "feature.source.deleteDialog.confirm", defaultMessage: "Delete source" })}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
