import type { SourceRead } from "@mtt/contracts";
import { useMutation } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { StatusCopy } from "@/components/status-copy";
import { sourceTitle } from "@/features/source/model";
import { sourceRepository } from "@/features/source/repository";
import { readApiError } from "@/lib/api-errors";
import { routes } from "@/router";

export type DeleteSourceDialogProps = {
  source: Pick<SourceRead, "id" | "label" | "server" | "topic">;
  /** The meshes that use the source; the API refuses to delete it while there are any. */
  attachedMeshes: Array<{ id: string; title: string }>;
  loading: boolean;
  /** The API says meshes use the source: the list may be stale. */
  onInUse: () => void;
  onClose: () => void;
};

export function DeleteSourceDialog({
  source,
  attachedMeshes,
  loading,
  onInUse,
  onClose,
}: DeleteSourceDialogProps): ReactElement {
  const { formatMessage } = useIntl();
  const destroy = useMutation(sourceRepository.destroy());
  const status = destroy.error ? readApiError(destroy.error).status : undefined;
  const blocked = loading || attachedMeshes.length > 0;

  function remove() {
    destroy.mutate(
      { sourceId: source.id },
      {
        onSuccess: onClose,
        onError: (error) => {
          if (readApiError(error).status === 409) {
            onInUse();
          }
        },
      },
    );
  }

  return (
    <ConfirmDialog
      title={formatMessage({ id: "feature.source.deleteDialog.title", defaultMessage: "Delete source" })}
      description={formatMessage(
        {
          id: "feature.source.deleteDialog.description",
          defaultMessage: "Data from {source} stops arriving. This can't be undone.",
        },
        { source: sourceTitle(source) },
      )}
      confirmLabel={formatMessage({ id: "feature.source.deleteDialog.confirm", defaultMessage: "Delete source" })}
      pendingLabel={formatMessage({ id: "feature.source.deleteDialog.deleting", defaultMessage: "Deleting" })}
      danger
      pending={destroy.isPending}
      disabled={blocked}
      error={
        destroy.error
          ? status === 409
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
                })
          : null
      }
      onConfirm={remove}
      onClose={onClose}
    >
      {attachedMeshes.length > 0 ? (
        <div className="flex flex-col gap-2">
          <StatusCopy>
            {formatMessage(
              {
                id: "feature.source.deleteDialog.attached",
                defaultMessage:
                  "{count, plural, one {This mesh uses the source. Set it back to the default broker, or delete it, before you delete the source.} other {These # meshes use the source. Set them back to the default broker, or delete them, before you delete the source.}}",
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
                  {mesh.title}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </ConfirmDialog>
  );
}
