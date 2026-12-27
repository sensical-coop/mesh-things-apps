import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { Modal } from "@/components/modal";
import { AlarmDetectorsForm } from "./alarm-detectors-form";

export function AlarmDetectorsDialog({
  onClose,
  deviceUuid,
  channel,
  label,
}: {
  onClose: () => void;
  deviceUuid: string;
  channel: string;
  label: string;
}): ReactElement {
  const { formatMessage } = useIntl();
  return (
    <Modal
      title={formatMessage(
        { id: "feature.alarm.detectorsDialog.title", defaultMessage: "Alarms for {label}" },
        { label },
      )}
      description={formatMessage({
        id: "feature.alarm.detectorsDialog.independenceNote",
        defaultMessage:
          "These watch this channel only. To be alerted when the whole device goes silent, turn on absence detection in its settings.",
      })}
      onClose={onClose}
    >
      <AlarmDetectorsForm deviceUuid={deviceUuid} channel={channel} onClose={onClose} />
    </Modal>
  );
}
