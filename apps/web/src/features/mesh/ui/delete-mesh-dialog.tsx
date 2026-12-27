import type { Mesh } from "@mtt/contracts";
import { useMutation } from "@tanstack/react-query";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { meshTitle } from "@/features/mesh/model";
import { meshRepository } from "@/features/mesh/repository";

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
    <ConfirmDialog
      title={formatMessage({ id: "feature.mesh.deleteDialog.title", defaultMessage: "Delete mesh" })}
      description={formatMessage(
        {
          id: "feature.mesh.deleteDialog.description",
          defaultMessage:
            "This deletes {mesh} and every device registered on it. This can't be undone. Its stored readings are deleted after a grace period. Export them first if you need them.",
        },
        { mesh: meshTitle(mesh) },
      )}
      confirmLabel={formatMessage({ id: "feature.mesh.deleteDialog.confirm", defaultMessage: "Delete mesh" })}
      pendingLabel={formatMessage({ id: "feature.mesh.deleteDialog.deleting", defaultMessage: "Deleting" })}
      danger
      pending={destroy.isPending}
      error={
        destroy.error
          ? formatMessage({
              id: "feature.mesh.deleteDialog.error",
              defaultMessage: "The mesh was not deleted. Try again.",
            })
          : null
      }
      onConfirm={() => destroy.mutate({ meshId: mesh.id })}
      onClose={onClose}
    />
  );
}
