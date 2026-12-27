import type { SinkCredentials, SinkRead } from "@mtt/contracts";
import { useMutation } from "@tanstack/react-query";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { sinkTitle } from "@/features/sink/model";
import { sinkRepository } from "@/features/sink/repository";
import { readApiError } from "@/lib/api-errors";

export type RotateSinkCredentialsDialogProps = {
  sink: Pick<SinkRead, "id" | "label">;
  onClose: () => void;
  onRotated: (credentials: SinkCredentials) => void;
};

/** A lost or leaked password: issue a new one, which also disconnects current consumers. */
export function RotateSinkCredentialsDialog({
  sink,
  onClose,
  onRotated,
}: RotateSinkCredentialsDialogProps): ReactElement {
  const { formatMessage } = useIntl();
  const rotate = useMutation({
    ...sinkRepository.rotateCredentials(),
    onSuccess: onRotated,
  });

  return (
    <ConfirmDialog
      title={formatMessage({ id: "feature.sink.rotate.title", defaultMessage: "Issue a new password" })}
      description={formatMessage(
        {
          id: "feature.sink.rotate.description",
          defaultMessage:
            "The current password of {sink} stops working and its consumers are disconnected until they use the new one.",
        },
        { sink: sinkTitle(sink) },
      )}
      confirmLabel={formatMessage({ id: "feature.sink.rotate.confirm", defaultMessage: "Issue new password" })}
      pendingLabel={formatMessage({ id: "feature.sink.rotate.issuing", defaultMessage: "Issuing" })}
      pending={rotate.isPending}
      error={
        rotate.error
          ? readApiError(rotate.error).status === 502
            ? formatMessage({
                id: "feature.sink.rotate.brokerFailed",
                defaultMessage: "The broker could not be told, so the old password still works. Try again.",
              })
            : formatMessage({
                id: "feature.sink.rotate.error",
                defaultMessage: "No new password was issued. Try again.",
              })
          : null
      }
      onConfirm={() => rotate.mutate({ sinkId: sink.id })}
      onClose={onClose}
    />
  );
}
