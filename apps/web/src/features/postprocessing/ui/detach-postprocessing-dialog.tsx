import type { DevicePostprocessing } from "@mtt/contracts";
import { Button } from "@mtt/ui/vendor/boardui/base/buttons/button";
import { useMutation } from "@tanstack/react-query";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { ErrorCopy } from "@/components/error-copy";
import { Modal } from "@/components/modal";
import { postprocessingRepository } from "@/features/postprocessing/repository";
import { errorMessages } from "@/lib/api-errors";
import { dialogActionsClass } from "@/lib/dialog-actions";

export type DetachPostprocessingDialogProps = {
  deviceUuid: string;
  postprocessing: DevicePostprocessing | null;
  onClose: () => void;
};

export function DetachPostprocessingDialog({
  deviceUuid,
  postprocessing,
  onClose,
}: DetachPostprocessingDialogProps): ReactElement {
  const { formatMessage } = useIntl();
  const detach = useMutation({
    ...postprocessingRepository.detach(),
    onSuccess: () => {
      onClose();
    },
  });

  // The dialog stays mounted, so a past error must not greet the next opening.
  function close() {
    detach.reset();
    onClose();
  }

  return (
    <Modal
      open={postprocessing !== null}
      title={formatMessage({ id: "feature.postprocessing.detach.title", defaultMessage: "Detach blueprint" })}
      description={
        postprocessing
          ? formatMessage(
              {
                id: "feature.postprocessing.detach.description",
                defaultMessage:
                  "{name} will stop running on this device and its channels ({channels}) will be removed, including their alarm settings and calibrations. Stored readings stay accessible.",
              },
              {
                name: postprocessing.blueprint_name,
                channels: postprocessing.outputs.map((output) => output.channel).join(", ") || "—",
              },
            )
          : ""
      }
      onClose={close}
    >
      <div className="flex flex-col gap-5">
        {detach.error ? <ErrorCopy>{errorMessages(detach.error).join(" ")}</ErrorCopy> : null}
        <div className={dialogActionsClass}>
          <Button type="button" variant="secondary" size="xs" onClick={close}>
            {formatMessage({ id: "feature.postprocessing.dialog.cancel", defaultMessage: "Cancel" })}
          </Button>
          <Button
            type="button"
            variant="danger"
            size="xs"
            disabled={detach.isPending || !postprocessing}
            onClick={() => postprocessing && detach.mutate({ deviceUuid, postprocessingId: postprocessing.id })}
          >
            {detach.isPending
              ? formatMessage({ id: "feature.postprocessing.detach.detaching", defaultMessage: "Detaching" })
              : formatMessage({ id: "feature.postprocessing.detach.confirm", defaultMessage: "Detach blueprint" })}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
