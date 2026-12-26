import type { SinkRead } from "@mtt/contracts";
import { Button } from "@mtt/ui/vendor/boardui/base/buttons/button";
import { useMutation } from "@tanstack/react-query";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { ErrorCopy } from "@/components/error-copy";
import { Modal } from "@/components/modal";
import { StatusCopy } from "@/components/status-copy";
import { sinkTitle } from "@/features/sink/model";
import { sinkRepository } from "@/features/sink/repository";
import { readApiError } from "@/lib/api-errors";
import { dialogActionsClass } from "@/lib/dialog-actions";

export type DeleteSinkDialogProps = {
  sink: Pick<SinkRead, "id" | "label" | "mesh_ids" | "device_ids"> | null;
  onClose: () => void;
  /** The API refuses to delete a sink with meshes or devices attached: edit it to detach them. */
  onEdit: () => void;
};

export function DeleteSinkDialog({ sink, onClose, onEdit }: DeleteSinkDialogProps): ReactElement {
  const { formatMessage } = useIntl();
  const destroy = useMutation({
    ...sinkRepository.destroy(),
    onSuccess: () => {
      onClose();
    },
  });
  const status = destroy.error ? readApiError(destroy.error).status : undefined;
  const attached = sink ? sink.mesh_ids.length + sink.device_ids.length : 0;

  // The dialog stays mounted, so a past error must not greet the next opening.
  function close() {
    destroy.reset();
    onClose();
  }

  return (
    <Modal
      open={sink !== null}
      title={formatMessage({ id: "feature.sink.deleteDialog.title", defaultMessage: "Delete sink" })}
      description={
        sink
          ? formatMessage(
              {
                id: "feature.sink.deleteDialog.description",
                defaultMessage:
                  "This revokes the credentials of {sink} and disconnects its consumers. This can't be undone.",
              },
              { sink: sinkTitle(sink) },
            )
          : ""
      }
      onClose={close}
    >
      <div className="flex flex-col gap-5">
        {attached > 0 || status === 409 ? (
          <StatusCopy>
            {formatMessage({
              id: "feature.sink.deleteDialog.attached",
              defaultMessage: "The sink still sends meshes or devices. Edit it, untick them all, then delete it.",
            })}
          </StatusCopy>
        ) : null}
        {destroy.error && status !== 409 ? (
          <ErrorCopy>
            {status === 502
              ? formatMessage({
                  id: "feature.sink.deleteDialog.brokerFailed",
                  defaultMessage: "The broker could not revoke the credentials, so the sink was kept. Try again.",
                })
              : formatMessage({
                  id: "feature.sink.deleteDialog.error",
                  defaultMessage: "The sink was not deleted. Try again.",
                })}
          </ErrorCopy>
        ) : null}
        <div className={dialogActionsClass}>
          <Button type="button" variant="secondary" size="xs" onClick={close}>
            {formatMessage({ id: "feature.sink.deleteDialog.cancel", defaultMessage: "Cancel" })}
          </Button>
          {attached > 0 ? (
            <Button type="button" size="xs" onClick={onEdit}>
              {formatMessage({ id: "feature.sink.deleteDialog.edit", defaultMessage: "Edit sink" })}
            </Button>
          ) : (
            <Button
              type="button"
              variant="danger"
              size="xs"
              disabled={destroy.isPending}
              onClick={() => sink && destroy.mutate({ sinkId: sink.id })}
            >
              {destroy.isPending
                ? formatMessage({ id: "feature.sink.deleteDialog.deleting", defaultMessage: "Deleting" })
                : formatMessage({ id: "feature.sink.deleteDialog.confirm", defaultMessage: "Delete sink" })}
            </Button>
          )}
        </div>
      </div>
    </Modal>
  );
}
