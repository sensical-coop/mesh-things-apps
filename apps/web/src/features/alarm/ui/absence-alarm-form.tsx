import type { DeviceRead } from "@mtt/contracts";
import { Button } from "@mtt/ui/vendor/boardui/base/buttons/button";
import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import type { FormEvent, ReactElement } from "react";
import { useIntl } from "react-intl";
import { ErrorCopy } from "@/components/error-copy";
import { deviceRepository } from "@/features/device/repository";
import { IntervalSecondsField } from "@/features/device/ui/interval-seconds-field";
import { readApiError, withReason } from "@/lib/api-errors";
import { dialogActionsClass } from "@/lib/dialog-actions";

/** Turns on absence detection, which never runs on a device without an interval to miss. For a `Modal`. */
export function AbsenceAlarmForm({ device, onClose }: { device: DeviceRead; onClose: () => void }): ReactElement {
  const { formatMessage } = useIntl();
  const [intervalError, setIntervalError] = useState<string>();
  const update = useMutation({
    ...deviceRepository.update(),
    onSuccess: onClose,
    onError: (failure) => setIntervalError(readApiError(failure).fields.publish_interval_seconds),
  });

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const interval = Number(new FormData(event.currentTarget).get("publish_interval_seconds")) || null;
    if (interval === null && !device.reading_interval_seconds) {
      setIntervalError(
        formatMessage({
          id: "feature.alarm.absenceForm.intervalRequired",
          defaultMessage: "Say how often this device publishes, so its silence can be noticed.",
        }),
      );
      return;
    }
    setIntervalError(undefined);
    update.mutate({
      deviceUuid: device.uuid,
      data: { absence_detection_enabled: true, publish_interval_seconds: interval },
    });
  }

  return (
    <form className="flex flex-col gap-5" onSubmit={onSubmit}>
      <IntervalSecondsField
        id="absence-publish"
        name="publish_interval_seconds"
        label={formatMessage({
          id: "feature.device.settingsDialog.publishInterval",
          defaultMessage: "Publish interval (s)",
        })}
        hint={formatMessage({
          id: "feature.device.settingsDialog.publishIntervalHint",
          defaultMessage: "Absence detection fires after several missed intervals.",
        })}
        defaultValue={device.publish_interval_seconds}
        error={intervalError}
      />
      {update.error ? (
        <ErrorCopy>
          {withReason(
            formatMessage({
              id: "feature.alarm.detectorsDialog.error",
              defaultMessage: "The alarm settings were not saved. Try again.",
            }),
            update.error,
          )}
        </ErrorCopy>
      ) : null}
      <div className={dialogActionsClass}>
        <Button type="button" variant="secondary" size="xs" onClick={onClose}>
          {formatMessage({ id: "feature.alarm.detectorsDialog.cancel", defaultMessage: "Cancel" })}
        </Button>
        <Button type="submit" size="xs" disabled={update.isPending}>
          {update.isPending
            ? formatMessage({ id: "feature.alarm.detectorsDialog.saving", defaultMessage: "Saving" })
            : formatMessage({ id: "feature.alarm.detectorsDialog.save", defaultMessage: "Save alarms" })}
        </Button>
      </div>
    </form>
  );
}
