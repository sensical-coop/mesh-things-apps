import type { DeviceRead } from "@mtt/contracts";
import { Button } from "@mtt/ui/vendor/boardui/base/buttons/button";
import { useMutation } from "@tanstack/react-query";
import type { FormEvent, ReactElement } from "react";
import { useIntl } from "react-intl";
import { ErrorCopy } from "@/components/error-copy";
import { FormCheckbox } from "@/components/form/form-checkbox";
import { Modal } from "@/components/modal";
import { archiveRepository } from "@/features/archive/repository";
import { useOwnerDirectory } from "@/features/auth/use-owner-directory";
import { deviceTitle } from "@/features/device/model";
import { useFormatters } from "@/hooks/use-formatters";
import { withReason } from "@/lib/api-errors";
import { dialogActionsClass } from "@/lib/dialog-actions";

export type ArchiveSettingsDialogProps = {
  device: DeviceRead;
  onClose: () => void;
};

/** Whether one device's readings go to the Parquet archive. The API has no other archive setting. */
export function ArchiveSettingsDialog({ device, onClose }: ArchiveSettingsDialogProps): ReactElement {
  const { formatMessage } = useIntl();
  const { formatWhen } = useFormatters();
  const { ownerName } = useOwnerDirectory();
  const update = useMutation({
    mutationFn: (enabled: boolean) => archiveRepository.setDeviceArchive(device.uuid, enabled),
    onSuccess: onClose,
  });
  const error = update.error
    ? withReason(
        formatMessage({
          id: "feature.archive.settingsDialog.error",
          defaultMessage: "The S3 storage setting was not saved.",
        }),
        update.error,
        "archive_enabled",
      )
    : null;

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const enabled = new FormData(event.currentTarget).get("archive_enabled") === "on";
    if (enabled === device.archive_enabled) {
      onClose();
      return;
    }
    update.mutate(enabled);
  }

  return (
    <Modal
      open
      title={formatMessage(
        { id: "feature.archive.settingsDialog.title", defaultMessage: "S3 storage for {device}" },
        { device: deviceTitle(device) },
      )}
      description={formatMessage({
        id: "feature.archive.settingsDialog.description",
        defaultMessage:
          "Keep this device's readings in S3 as hourly Parquet files you can download or query from the Archive page.",
      })}
      onClose={onClose}
    >
      <form className="flex flex-col gap-5" onSubmit={onSubmit}>
        <div className="flex flex-col gap-2">
          <FormCheckbox
            id={`archive-${device.uuid}`}
            name="archive_enabled"
            label={formatMessage({
              id: "feature.archive.settingsDialog.enable",
              defaultMessage: "Store this device's readings in the Archive",
            })}
            hint={formatMessage({
              id: "feature.archive.settingsDialog.enableHint",
              defaultMessage:
                "From now on, its decoded and derived readings are stored. Turning it off stops storing new ones, but keeps already stored data.",
            })}
            defaultChecked={device.archive_enabled === true}
          />
          {device.archive_enabled && device.archive_enabled_at ? (
            <p className="ps-6 text-caption-1-regular text-text-tertiary">
              {device.archive_enabled_by
                ? formatMessage(
                    {
                      id: "feature.archive.settingsDialog.enabledBy",
                      defaultMessage: "Stored since {when}, switched on by {name}.",
                    },
                    { when: formatWhen(device.archive_enabled_at), name: ownerName(device.archive_enabled_by) },
                  )
                : formatMessage(
                    { id: "feature.archive.settingsDialog.enabledAt", defaultMessage: "Stored since {when}." },
                    { when: formatWhen(device.archive_enabled_at) },
                  )}
            </p>
          ) : null}
        </div>
        {error ? <ErrorCopy>{error}</ErrorCopy> : null}
        <div className={dialogActionsClass}>
          <Button type="button" variant="secondary" size="xs" onClick={onClose}>
            {formatMessage({ id: "feature.archive.settingsDialog.cancel", defaultMessage: "Cancel" })}
          </Button>
          <Button type="submit" size="xs" disabled={update.isPending}>
            {update.isPending
              ? formatMessage({ id: "feature.archive.settingsDialog.saving", defaultMessage: "Saving" })
              : formatMessage({ id: "feature.archive.settingsDialog.save", defaultMessage: "Save storage setting" })}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
