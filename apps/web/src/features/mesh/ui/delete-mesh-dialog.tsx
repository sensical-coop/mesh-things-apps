import type { Mesh } from "@mtt/contracts";
import { Button } from "@mtt/ui/vendor/boardui/base/buttons/button";
import { useMutation } from "@tanstack/react-query";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { ErrorCopy } from "@/components/error-copy";
import { Modal } from "@/components/modal";
import { meshTitle } from "@/features/mesh/model";
import { meshRepository } from "@/features/mesh/repository";
import { dialogActionsClass } from "@/lib/dialog-actions";

export function DeleteMeshDialog({
  mesh,
  onClose,
  onDeleted,
}: {
  mesh: Pick<Mesh, "id" | "label" | "channel_id">;
  onClose: () => void;
  onDeleted?: () => void | Promise<void>;
}): ReactElement {
  const { formatMessage } = useIntl();
  const destroy = useMutation({
    ...meshRepository.destroy(),
    // Awaited, so the page has left the deleted mesh before the cache refetches every query.
    onSuccess: async () => {
      onClose();
      await onDeleted?.();
    },
  });

  return (
    <Modal
      title={formatMessage({ id: "feature.mesh.deleteDialog.title", defaultMessage: "Delete mesh" })}
      description={formatMessage(
        {
          id: "feature.mesh.deleteDialog.description",
          defaultMessage:
            "This deletes {mesh} and every device registered on it. This can't be undone. Its stored readings are deleted after a grace period. Export them first if you need them.",
        },
        { mesh: meshTitle(mesh) },
      )}
      onClose={onClose}
    >
      <div className="flex flex-col gap-5">
        {destroy.error ? (
          <ErrorCopy>
            {formatMessage({
              id: "feature.mesh.deleteDialog.error",
              defaultMessage: "The mesh was not deleted. Try again.",
            })}
          </ErrorCopy>
        ) : null}
        <div className={dialogActionsClass}>
          <Button type="button" variant="secondary" size="xs" onClick={onClose}>
            {formatMessage({ id: "feature.mesh.deleteDialog.cancel", defaultMessage: "Cancel" })}
          </Button>
          <Button
            type="button"
            variant="danger"
            size="xs"
            disabled={destroy.isPending}
            onClick={() => destroy.mutate({ meshId: mesh.id })}
          >
            {destroy.isPending
              ? formatMessage({ id: "feature.mesh.deleteDialog.deleting", defaultMessage: "Deleting" })
              : formatMessage({ id: "feature.mesh.deleteDialog.confirm", defaultMessage: "Delete mesh" })}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
