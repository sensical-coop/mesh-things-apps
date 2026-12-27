import type { SourceRead } from "@mtt/contracts";
import { useMutation } from "@tanstack/react-query";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { sourceTitle } from "@/features/source/model";
import { sourceRepository } from "@/features/source/repository";
import { readApiError } from "@/lib/api-errors";

export type RestartSourceDialogProps = {
  source: Pick<SourceRead, "id" | "label" | "server" | "topic">;
  onClose: () => void;
  onRestarted: (source: SourceRead) => void;
};

/** Reconnect a source's bridge, for one that shows connected but has stopped bringing in data. */
export function RestartSourceDialog({ source, onClose, onRestarted }: RestartSourceDialogProps): ReactElement {
  const { formatMessage } = useIntl();
  const restart = useMutation({
    ...sourceRepository.restart(),
    onSuccess: (restarted) => {
      onRestarted(restarted);
      onClose();
    },
  });
  const status = restart.error ? readApiError(restart.error).status : undefined;

  return (
    <ConfirmDialog
      title={formatMessage({ id: "feature.source.restartDialog.title", defaultMessage: "Restart source" })}
      description={formatMessage(
        {
          id: "feature.source.restartDialog.description",
          defaultMessage:
            "This reconnects {source} and subscribes to its topic again. Use it when the source shows connected but its meshes have stopped receiving data. Messages sent during the restart, a few seconds at most, may be missed.",
        },
        { source: sourceTitle(source) },
      )}
      confirmLabel={formatMessage({ id: "feature.source.restartDialog.confirm", defaultMessage: "Restart source" })}
      pendingLabel={formatMessage({ id: "feature.source.restartDialog.restarting", defaultMessage: "Restarting" })}
      pending={restart.isPending}
      error={
        restart.error
          ? status === 409
            ? formatMessage({
                id: "feature.source.restartDialog.paused",
                defaultMessage: "This source is paused. Renew its terms to start it again.",
              })
            : status === 502
              ? formatMessage({
                  id: "feature.source.restartDialog.bridgeFailed",
                  defaultMessage: "The broker could not restart the bridge. Try again in a minute.",
                })
              : formatMessage({
                  id: "feature.source.restartDialog.error",
                  defaultMessage: "The source was not restarted. Try again.",
                })
          : null
      }
      onConfirm={() => restart.mutate({ sourceId: source.id })}
      onClose={onClose}
    />
  );
}
