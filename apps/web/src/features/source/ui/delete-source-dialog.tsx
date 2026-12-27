import type { SourceRead } from "@mtt/contracts";
import { Button } from "@mtt/ui/vendor/boardui/base/buttons/button";
import { useMutation } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { ErrorCopy } from "@/components/error-copy";
import { Modal } from "@/components/modal";
import { StatusCopy } from "@/components/status-copy";
import { sourceTitle } from "@/features/source/model";
import { sourceRepository } from "@/features/source/repository";
import { readApiError } from "@/lib/api-errors";
import { dialogActionsClass } from "@/lib/dialog-actions";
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
    <Modal
      title={formatMessage({ id: "feature.source.deleteDialog.title", defaultMessage: "Delete source" })}
      description={formatMessage(
        {
          id: "feature.source.deleteDialog.description",
          defaultMessage: "This stops bridging {source} into this instance. This can't be undone.",
        },
        { source: sourceTitle(source) },
      )}
      onClose={onClose}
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
                    {mesh.title}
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
          <Button type="button" variant="secondary" size="xs" onClick={onClose}>
            {formatMessage({ id: "feature.source.deleteDialog.cancel", defaultMessage: "Cancel" })}
          </Button>
          <Button type="button" variant="danger" size="xs" disabled={destroy.isPending || blocked} onClick={remove}>
            {destroy.isPending
              ? formatMessage({ id: "feature.source.deleteDialog.deleting", defaultMessage: "Deleting" })
              : formatMessage({ id: "feature.source.deleteDialog.confirm", defaultMessage: "Delete source" })}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
