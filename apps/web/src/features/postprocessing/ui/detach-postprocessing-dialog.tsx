import type { DevicePostprocessing } from "@mtt/contracts";
import { useMutation } from "@tanstack/react-query";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { postprocessingRepository } from "@/features/postprocessing/repository";
import { errorMessages } from "@/lib/api-errors";

export type DetachPostprocessingDialogProps = {
  deviceUuid: string;
  postprocessing: DevicePostprocessing;
  onClose: () => void;
};

export function DetachPostprocessingDialog({
  deviceUuid,
  postprocessing,
  onClose,
}: DetachPostprocessingDialogProps): ReactElement {
  const { formatMessage } = useIntl();
  const detach = useMutation({ ...postprocessingRepository.detach(), onSuccess: onClose });

  return (
    <ConfirmDialog
      title={formatMessage({ id: "feature.postprocessing.detach.title", defaultMessage: "Detach blueprint" })}
      description={formatMessage(
        {
          id: "feature.postprocessing.detach.description",
          defaultMessage:
            "{name} will stop running on this device and its channels ({channels}) will be removed, including their alarm settings and calibrations. Stored readings stay accessible.",
        },
        {
          name: postprocessing.blueprint_name,
          channels: postprocessing.outputs.map((output) => output.channel).join(", ") || "—",
        },
      )}
      confirmLabel={formatMessage({ id: "feature.postprocessing.detach.confirm", defaultMessage: "Detach blueprint" })}
      pendingLabel={formatMessage({ id: "feature.postprocessing.detach.detaching", defaultMessage: "Detaching" })}
      danger
      pending={detach.isPending}
      error={detach.error ? errorMessages(detach.error).join(" ") : null}
      onConfirm={() => detach.mutate({ deviceUuid, postprocessingId: postprocessing.id })}
      onClose={onClose}
    />
  );
}
