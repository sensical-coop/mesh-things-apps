import type { AlarmRule } from "@mtt/contracts";
import { useMutation } from "@tanstack/react-query";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { alarmRepository } from "@/features/alarm/repository";
import { withReason } from "@/lib/api-errors";

/** `label` names the alarm: its device, channel, name, condition and severity. */
export type DeleteAlarmDialogProps = { rule: AlarmRule; label: string; onClose: () => void };

export function DeleteAlarmDialog({ rule, label, onClose }: DeleteAlarmDialogProps): ReactElement {
  const { formatMessage } = useIntl();
  const remove = useMutation(alarmRepository.remove());
  const title = formatMessage({ id: "feature.alarm.deleteDialog.title", defaultMessage: "Delete alarm" });

  return (
    <ConfirmDialog
      title={title}
      description={formatMessage(
        {
          id: "feature.alarm.deleteDialog.description",
          defaultMessage: "{alarm}. The alarms already raised are stored in the history.",
        },
        { alarm: label },
      )}
      confirmLabel={title}
      pendingLabel={formatMessage({ id: "feature.alarm.deleteDialog.pending", defaultMessage: "Deleting" })}
      danger
      pending={remove.isPending}
      error={
        remove.error
          ? withReason(
              formatMessage({
                id: "feature.alarm.deleteDialog.failed",
                defaultMessage: "The alarm was not deleted.",
              }),
              remove.error,
            )
          : null
      }
      onConfirm={() => remove.mutate({ deviceUuid: rule.device_uuid, ruleId: rule.id }, { onSuccess: onClose })}
      onClose={onClose}
    />
  );
}
