import type { DeviceRead } from "@mtt/contracts";
import { Button } from "@mtt/ui/vendor/boardui/base/buttons/button";
import { FieldGroup } from "@mtt/ui/vendor/shadcn/field";
import { useState } from "react";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { FormField } from "@/components/form/form-field";
import { FormSelect } from "@/components/form/form-select";
import { LoadError } from "@/components/load-error";
import { Modal } from "@/components/modal";
import { deviceTitle } from "@/features/device/model";
import { useDeviceMeasurementsQuery } from "@/features/device/queries";
import { useMeasurementName } from "@/hooks/use-measurement-name";
import { dialogActionsClass } from "@/lib/dialog-actions";
import { isChartableMeasurement } from "@/lib/measurement";
import { AbsenceAlarmForm } from "./absence-alarm-form";
import { AlarmDetectorsForm } from "./alarm-detectors-form";

/** No channel is called this: they all have a dot. */
const WHOLE_DEVICE = "device";

export type NewAlarmDialogProps = {
  /** The mesh's. Nothing is read from a blocked one, so it can't alarm. */
  devices: ReadonlyArray<DeviceRead>;
  onClose: () => void;
};

/** Picks a device, then one of its channels or all of it, and shows the alarms of that. */
export function NewAlarmDialog({ devices, onClose }: NewAlarmDialogProps): ReactElement {
  const { formatMessage } = useIntl();
  const measurementName = useMeasurementName();
  const allowed = devices.filter((device) => device.is_allowed);
  const [deviceUuid, setDeviceUuid] = useState(allowed.length === 1 ? allowed[0]!.uuid : "");
  const [watched, setWatched] = useState("");
  const device = allowed.find((candidate) => candidate.uuid === deviceUuid);
  const measurements = useDeviceMeasurementsQuery(deviceUuid, Boolean(device));
  const channels = (measurements.data ?? [])
    .map((row) => row.measurement_type)
    .filter(isChartableMeasurement)
    .map((type) => ({ value: type.channel, label: measurementName(type.channel, type.display_name) }))
    .sort((a, b) => a.label.localeCompare(b.label));

  return (
    <Modal
      title={formatMessage({ id: "feature.alarm.newDialog.title", defaultMessage: "New alarm" })}
      description={formatMessage({
        id: "feature.alarm.newDialog.description",
        defaultMessage: "Watch one channel of a device, or the whole device for silence.",
      })}
      onClose={onClose}
    >
      <FieldGroup>
        <FormField
          id="new-alarm-device"
          label={formatMessage({ id: "feature.alarm.newDialog.device", defaultMessage: "Device" })}
          hint={
            allowed.length < devices.length
              ? formatMessage({
                  id: "feature.alarm.newDialog.blockedHint",
                  defaultMessage: "Blocked devices are left out: nothing is read from them.",
                })
              : undefined
          }
        >
          <FormSelect
            id="new-alarm-device"
            name="device"
            items={allowed
              .map((candidate) => ({ value: candidate.uuid, label: deviceTitle(candidate) }))
              .sort((a, b) => a.label.localeCompare(b.label))}
            value={deviceUuid}
            onValueChange={(next) => {
              setDeviceUuid(next);
              setWatched("");
            }}
            placeholder={formatMessage({
              id: "feature.alarm.newDialog.devicePlaceholder",
              defaultMessage: "Choose a device",
            })}
          />
        </FormField>
        <FormField
          id="new-alarm-channel"
          label={formatMessage({ id: "feature.alarm.newDialog.watch", defaultMessage: "What to watch" })}
        >
          <FormSelect
            id="new-alarm-channel"
            name="channel"
            items={[
              {
                value: WHOLE_DEVICE,
                label: formatMessage({
                  id: "feature.alarm.newDialog.wholeDevice",
                  defaultMessage: "The whole device, for silence",
                }),
              },
              ...channels,
            ]}
            value={watched}
            onValueChange={setWatched}
            placeholder={formatMessage({
              id: "feature.alarm.newDialog.watchPlaceholder",
              defaultMessage: "Choose a channel or the whole device",
            })}
            disabled={!device || measurements.isLoading}
          />
        </FormField>
      </FieldGroup>
      <LoadError query={measurements}>
        {formatMessage({ id: "feature.alarm.newDialog.channelsError", defaultMessage: "Its channels didn't load." })}
      </LoadError>
      {device && watched === WHOLE_DEVICE ? (
        <AbsenceAlarmForm key={device.uuid} device={device} onClose={onClose} />
      ) : device && watched ? (
        <AlarmDetectorsForm
          key={`${device.uuid}:${watched}`}
          deviceUuid={device.uuid}
          channel={watched}
          onClose={onClose}
        />
      ) : (
        <div className={dialogActionsClass}>
          <Button type="button" variant="secondary" size="xs" onClick={onClose}>
            {formatMessage({ id: "feature.alarm.detectorsDialog.cancel", defaultMessage: "Cancel" })}
          </Button>
        </div>
      )}
    </Modal>
  );
}
