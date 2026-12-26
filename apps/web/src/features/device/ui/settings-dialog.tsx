import type { DeviceRead } from "@mtt/contracts";
import { parseCoordinate } from "@mtt/domain/device/Coordinate";
import { Button } from "@mtt/ui/vendor/boardui/base/buttons/button";
import { FieldGroup } from "@mtt/ui/vendor/shadcn/field";
import { Input } from "@mtt/ui/vendor/shadcn/input";
import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import type { FormEvent, ReactElement } from "react";
import { useIntl } from "react-intl";
import { ErrorCopy } from "@/components/error-copy";
import { FormCheckbox } from "@/components/form/form-checkbox";
import { FormField } from "@/components/form/form-field";
import { Modal } from "@/components/modal";
import { deviceTitle } from "@/features/device/model";
import { deviceRepository } from "@/features/device/repository";
import { IntervalSecondsField } from "@/features/device/ui/interval-seconds-field";
import { formLevelMessage, readApiError } from "@/lib/api-errors";
import { dialogActionsClass } from "@/lib/dialog-actions";

export function DeviceSettingsDialog({
  device,
  open,
  onClose,
}: {
  device: DeviceRead;
  open: boolean;
  onClose: () => void;
}): ReactElement {
  const { formatMessage } = useIntl();
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const update = useMutation({
    ...deviceRepository.update(),
    onSuccess: onClose,
    onError: (failure) => setFieldErrors(readApiError(failure).fields),
  });

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const lat = parseCoordinate(String(form.get("latitude") ?? ""), 90);
    const lon = parseCoordinate(String(form.get("longitude") ?? ""), 180);
    const invalid = formatMessage({
      id: "feature.device.settingsDialog.coordinateInvalid",
      defaultMessage: "Enter decimal degrees, e.g. 41.3851.",
    });
    const coordinateErrors: Record<string, string> = {
      ...(lat.ok ? {} : { latitude: invalid }),
      ...(lon.ok ? {} : { longitude: invalid }),
    };
    if (!lat.ok || !lon.ok) {
      setFieldErrors(coordinateErrors);
      return;
    }
    if ((lat.value === null) !== (lon.value === null)) {
      setFieldErrors({
        [lat.value === null ? "latitude" : "longitude"]: formatMessage({
          id: "feature.device.settingsDialog.latLonError",
          defaultMessage: "Latitude and longitude must be provided together.",
        }),
      });
      return;
    }
    setFieldErrors({});
    update.mutate({
      deviceUuid: device.uuid,
      data: {
        is_allowed: form.get("is_allowed") === "on",
        is_gateway: form.get("is_gateway") === "on",
        absence_detection_enabled: form.get("absence_detection_enabled") === "on",
        reading_interval_seconds: Number(form.get("reading_interval_seconds")) || null,
        publish_interval_seconds: Number(form.get("publish_interval_seconds")) || null,
        latitude: lat.value,
        longitude: lon.value,
      },
    });
  }

  // The dialog stays mounted, so a past error must not greet the next opening.
  function close() {
    setFieldErrors({});
    update.reset();
    onClose();
  }

  return (
    <Modal
      open={open}
      title={formatMessage(
        { id: "feature.device.settingsDialog.title", defaultMessage: "Edit {name}" },
        { name: deviceTitle(device) },
      )}
      description={formatMessage({
        id: "feature.device.settingsDialog.description",
        defaultMessage: "Blueprints are attached from the Postprocessing panel.",
      })}
      onClose={close}
    >
      <form key={`${device.uuid}-${open}`} className="flex flex-col gap-5" onSubmit={onSubmit}>
        <FieldGroup>
          <FormCheckbox
            id="device-allowed"
            name="is_allowed"
            label={formatMessage({ id: "feature.device.settingsDialog.allowed", defaultMessage: "Allowed" })}
            hint={formatMessage({
              id: "feature.device.settingsDialog.allowedHint",
              defaultMessage:
                "Only allowed devices have their packets decoded and stored. Disallow a device before moving it to another mesh.",
            })}
            defaultChecked={device.is_allowed}
          />
          <FormCheckbox
            id="device-gateway"
            name="is_gateway"
            label={formatMessage({
              id: "feature.device.settingsDialog.gateway",
              defaultMessage: "This device is a gateway",
            })}
            defaultChecked={device.is_gateway}
          />
          <FormCheckbox
            id="device-alarms"
            name="absence_detection_enabled"
            label={formatMessage({
              id: "feature.device.settingsDialog.alarms",
              defaultMessage: "Enable absence detection",
            })}
            hint={formatMessage({
              id: "feature.device.settingsDialog.alarmsHint",
              defaultMessage: "Per-channel detectors are configured separately.",
            })}
            defaultChecked={device.absence_detection_enabled}
          />
          <div className="grid gap-5 sm:grid-cols-2 sm:gap-3">
            <IntervalSecondsField
              id="device-reading"
              name="reading_interval_seconds"
              label={formatMessage({
                id: "feature.device.settingsDialog.readingInterval",
                defaultMessage: "Reading interval (s)",
              })}
              hint={formatMessage({
                id: "feature.device.settingsDialog.readingIntervalHint",
                defaultMessage: "Used to spot gaps in a channel's history.",
              })}
              defaultValue={device.reading_interval_seconds}
              error={fieldErrors.reading_interval_seconds}
            />
            <IntervalSecondsField
              id="device-publish"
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
              error={fieldErrors.publish_interval_seconds}
            />
          </div>
          <div className="grid gap-5 sm:grid-cols-2 sm:gap-3">
            <FormField
              id="device-lat"
              label={formatMessage({ id: "feature.device.settingsDialog.latitude", defaultMessage: "Latitude" })}
              hint={formatMessage({
                id: "feature.device.settingsDialog.latitudeHint",
                defaultMessage: "-90 to 90. Leave both blank to use the position the node reports.",
              })}
              error={fieldErrors.latitude}
            >
              <Input
                id="device-lat"
                name="latitude"
                inputMode="decimal"
                autoComplete="off"
                className="tabular-nums"
                defaultValue={device.latitude ?? ""}
              />
            </FormField>
            <FormField
              id="device-lon"
              label={formatMessage({ id: "feature.device.settingsDialog.longitude", defaultMessage: "Longitude" })}
              hint={formatMessage({
                id: "feature.device.settingsDialog.longitudeHint",
                defaultMessage: "-180 to 180.",
              })}
              error={fieldErrors.longitude}
            >
              <Input
                id="device-lon"
                name="longitude"
                inputMode="decimal"
                autoComplete="off"
                className="tabular-nums"
                defaultValue={device.longitude ?? ""}
              />
            </FormField>
          </div>
        </FieldGroup>
        {update.error ? (
          <ErrorCopy>
            {formatMessage({
              id: "feature.device.settingsDialog.updateFailed",
              defaultMessage: "The settings were not saved. Check the fields and try again.",
            })}
            {formLevelMessage(update.error) ? ` ${formLevelMessage(update.error)}` : ""}
          </ErrorCopy>
        ) : null}
        <div className={dialogActionsClass}>
          <Button type="button" variant="secondary" size="xs" onClick={close}>
            {formatMessage({ id: "feature.device.settingsDialog.cancel", defaultMessage: "Cancel" })}
          </Button>
          <Button type="submit" size="xs" disabled={update.isPending}>
            {update.isPending
              ? formatMessage({ id: "feature.device.settingsDialog.saving", defaultMessage: "Saving" })
              : formatMessage({ id: "feature.device.settingsDialog.save", defaultMessage: "Save settings" })}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
