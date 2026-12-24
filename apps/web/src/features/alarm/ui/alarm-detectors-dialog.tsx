import { DetectorEnum } from "@mtt/contracts";
import { validRangeIsPair } from "@mtt/domain/measurement/detectors";
import { Button } from "@mtt/ui/vendor/boardui/base/buttons/button";
import { FieldGroup } from "@mtt/ui/vendor/shadcn/field";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useState } from "react";
import type { FormEvent, ReactElement } from "react";
import { useIntl } from "react-intl";
import { FormCheckbox } from "@/components/form/form-checkbox";
import { FormField } from "@/components/form/form-field";
import { FormNumber } from "@/components/form/form-number";
import { Modal } from "@/components/modal";
import { SkeletonFields } from "@/components/skeleton-fields";
import { StatusCopy } from "@/components/status-copy";
import { alarmRepository } from "@/features/alarm/repository";
import { deviceRepository } from "@/features/device/repository";
import { useDetectorName } from "@/hooks/use-detector-name";
import { useFormatters } from "@/hooks/use-formatters";
import { formLevelMessage, readApiError } from "@/lib/api-errors";
import { dialogActionsClass } from "@/lib/dialog-actions";

type MeasurementAlarms = {
  enabled_detectors: Array<DetectorEnum>;
  valid_min: number | null;
  valid_max: number | null;
};

export function AlarmDetectorsDialog({
  open,
  onClose,
  deviceUuid,
  channel,
  label,
}: {
  open: boolean;
  onClose: () => void;
  deviceUuid: string;
  channel: string;
  label: string;
}): ReactElement {
  const { formatMessage } = useIntl();
  const detectorName = useDetectorName();
  const { formatSecondsAsHms } = useFormatters();
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  // Bounds without the range detector are kept but never alarm, so that save is confirmed first.
  const [rangeOff, setRangeOff] = useState<MeasurementAlarms | null>(null);
  // What a failed save sent, so the form comes back with it, a Range turned on from the confirmation included.
  const [unsaved, setUnsaved] = useState<MeasurementAlarms | null>(null);

  const updateMeasurement = useMutation(deviceRepository.measurementUpdate());

  const device = useQuery({ ...deviceRepository.retrieve(deviceUuid), enabled: open });
  const measurements = useQuery({ ...deviceRepository.measurements(deviceUuid), enabled: open });
  const row = measurements.data?.find((m) => m.measurement_type.channel === channel);
  const variants = useQuery({ ...deviceRepository.telemetryVariants(deviceUuid), enabled: open });
  const variant = variants.data?.find((v) => v.telemetry_variant.id === row?.telemetry_variant_id);
  const detectorsQuery = useQuery({ ...alarmRepository.detectors(), enabled: open });
  const measurementDetectors = (detectorsQuery.data ?? []).filter((d) => d.scope === "measurement");

  const loading = measurements.isPending || detectorsQuery.isPending || device.isPending;
  const effective = new Set(row?.effective_detectors ?? []);
  const readingInterval =
    device.data?.reading_interval_seconds ?? variant?.telemetry_variant.default_reading_interval_seconds ?? null;

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const enabledDetectors = measurementDetectors.flatMap((d) => {
      const name = DetectorEnum.safeParse(d.name);
      return name.success && form.get(`detector-${d.name}`) === "on" ? [name.data] : [];
    });
    const min = String(form.get("valid_min") ?? "").trim();
    const max = String(form.get("valid_max") ?? "").trim();
    const validMin = min === "" ? null : Number(min);
    const validMax = max === "" ? null : Number(max);
    if (!validRangeIsPair(validMin, validMax)) {
      setError(
        formatMessage({
          id: "feature.alarm.detectorsDialog.rangePairError",
          defaultMessage: "Min and max must be set or cleared together.",
        }),
      );
      return;
    }
    setError(null);
    setFieldErrors({});
    const data = { enabled_detectors: enabledDetectors, valid_min: validMin, valid_max: validMax };
    if (validMin !== null && !enabledDetectors.includes("range")) {
      setRangeOff(data);
      return;
    }
    await save(data);
  }

  async function save(data: MeasurementAlarms) {
    // A double submit would send the same update twice.
    if (!row || updateMeasurement.isPending) {
      return;
    }
    setRangeOff(null);
    try {
      await updateMeasurement.mutateAsync({ deviceUuid, measurementId: row.id, data });
      onClose();
    } catch (error_) {
      setUnsaved(data);
      const { fields } = readApiError(error_);
      setFieldErrors(fields);
      const extra = fields.enabled_detectors ?? formLevelMessage(error_);
      setError(
        formatMessage({
          id: "feature.alarm.detectorsDialog.error",
          defaultMessage: "The alarm settings were not saved. Try again.",
        }) + (extra ? ` ${extra}` : ""),
      );
    }
  }

  return (
    <Modal
      open={open}
      title={formatMessage(
        { id: "feature.alarm.detectorsDialog.title", defaultMessage: "Alarms for {label}" },
        { label },
      )}
      onClose={onClose}
    >
      <p className="mb-4 text-caption-1-regular text-text-tertiary">
        {formatMessage({
          id: "feature.alarm.detectorsDialog.independenceNote",
          defaultMessage:
            'These run regardless of the device\'s own "Enable absence detection" setting, which only covers the device being silent.',
        })}
      </p>
      {loading ? <SkeletonFields /> : null}
      {!loading && !row ? (
        <StatusCopy>
          {formatMessage({
            id: "feature.alarm.detectorsDialog.notFound",
            defaultMessage: "This channel isn't reporting for this device yet.",
          })}
        </StatusCopy>
      ) : null}
      {!loading && row && rangeOff ? (
        <div className="flex flex-col gap-5">
          <StatusCopy>
            {formatMessage(
              {
                id: "feature.alarm.detectorsDialog.rangeOffConfirm",
                defaultMessage:
                  "The range {min} to {max} is set, but the {range} detector is not ticked, so readings outside it will not raise an alarm.",
              },
              { min: rangeOff.valid_min, max: rangeOff.valid_max, range: detectorName("range") },
            )}
          </StatusCopy>
          <div className="flex flex-col-reverse gap-2 [&_button]:w-full">
            <Button type="button" variant="secondary" size="small" onClick={() => setRangeOff(null)}>
              {formatMessage({ id: "feature.alarm.detectorsDialog.rangeOffBack", defaultMessage: "Back" })}
            </Button>
            <Button
              type="button"
              variant="secondary"
              size="small"
              disabled={updateMeasurement.isPending}
              onClick={() => void save(rangeOff)}
            >
              {formatMessage({
                id: "feature.alarm.detectorsDialog.rangeOffSave",
                defaultMessage: "Save without range alarms",
              })}
            </Button>
            <Button
              type="button"
              size="small"
              disabled={updateMeasurement.isPending}
              onClick={() => void save({ ...rangeOff, enabled_detectors: [...rangeOff.enabled_detectors, "range"] })}
            >
              {formatMessage({
                id: "feature.alarm.detectorsDialog.rangeOffEnable",
                defaultMessage: "Turn on range alarms and save",
              })}
            </Button>
          </div>
        </div>
      ) : null}
      {!loading && row ? (
        // Hidden rather than unmounted while confirming, so Back keeps what was typed.
        <form
          key={`${row.id}:${JSON.stringify(unsaved)}`}
          hidden={rangeOff !== null}
          className={rangeOff ? "hidden" : "flex flex-col gap-5"}
          onSubmit={(event) => void onSubmit(event)}
        >
          <FieldGroup>
            {measurementDetectors.map((detector) => {
              return (
                <div key={detector.name} className="flex flex-col gap-2">
                  <FormCheckbox
                    id={`detector-${detector.name}`}
                    name={`detector-${detector.name}`}
                    label={detectorName(detector.name)}
                    defaultChecked={
                      unsaved
                        ? unsaved.enabled_detectors.some((d) => d === detector.name)
                        : effective.has(detector.name)
                    }
                  />
                  <p className="ps-6 text-caption-1-regular text-text-secondary">{detector.description}</p>
                  {detector.name === "range" ? (
                    <div className="ms-6 flex flex-wrap items-end gap-3">
                      <FormField
                        id="detector-valid-min"
                        label={formatMessage({
                          id: "feature.alarm.detectorsDialog.validMin",
                          defaultMessage: "Min",
                        })}
                        error={fieldErrors.valid_min}
                      >
                        <FormNumber
                          id="detector-valid-min"
                          name="valid_min"
                          step="any"
                          defaultValue={(unsaved ? unsaved.valid_min : row.valid_min) ?? undefined}
                        />
                      </FormField>
                      <FormField
                        id="detector-valid-max"
                        label={formatMessage({
                          id: "feature.alarm.detectorsDialog.validMax",
                          defaultMessage: "Max",
                        })}
                        error={fieldErrors.valid_max}
                      >
                        <FormNumber
                          id="detector-valid-max"
                          name="valid_max"
                          step="any"
                          defaultValue={(unsaved ? unsaved.valid_max : row.valid_max) ?? undefined}
                        />
                      </FormField>
                    </div>
                  ) : null}
                  {detector.name === "completeness" ? (
                    <p className="ps-6 text-caption-1-regular text-text-tertiary">
                      {readingInterval != null
                        ? formatMessage(
                            {
                              id: "feature.alarm.detectorsDialog.readingIntervalHint",
                              defaultMessage: "Uses this device's reading interval: {interval}.",
                            },
                            { interval: formatSecondsAsHms(readingInterval) },
                          )
                        : formatMessage({
                            id: "feature.alarm.detectorsDialog.noReadingInterval",
                            defaultMessage: "No reading interval configured yet.",
                          })}
                    </p>
                  ) : null}
                </div>
              );
            })}
          </FieldGroup>
          {error ? <StatusCopy>{error}</StatusCopy> : null}
          <div className={dialogActionsClass}>
            <Button type="button" variant="secondary" size="small" onClick={onClose}>
              {formatMessage({ id: "feature.alarm.detectorsDialog.cancel", defaultMessage: "Cancel" })}
            </Button>
            <Button type="submit" size="small" disabled={updateMeasurement.isPending}>
              {updateMeasurement.isPending
                ? formatMessage({ id: "feature.alarm.detectorsDialog.saving", defaultMessage: "Saving" })
                : formatMessage({ id: "feature.alarm.detectorsDialog.save", defaultMessage: "Save alarms" })}
            </Button>
          </div>
        </form>
      ) : null}
    </Modal>
  );
}
