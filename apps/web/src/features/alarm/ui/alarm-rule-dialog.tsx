import type { AlarmRule, DeviceRead } from "@mtt/contracts";
import { formatUnit } from "@mtt/domain/measurement/unit";
import { Button } from "@mtt/ui/vendor/boardui/base/buttons/button";
import { FieldGroup } from "@mtt/ui/vendor/shadcn/field";
import { Input } from "@mtt/ui/vendor/shadcn/input";
import { useMutation } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useState } from "react";
import type { FormEvent, ReactElement } from "react";
import { defineMessages, useIntl } from "react-intl";
import { DetailItem } from "@/components/detail-item";
import { ErrorCopy } from "@/components/error-copy";
import { FormField } from "@/components/form/form-field";
import { FormNumber } from "@/components/form/form-number";
import { FormSelect } from "@/components/form/form-select";
import { LoadError } from "@/components/load-error";
import { Modal } from "@/components/modal";
import { DURATION_LIMITS, suggestedDuration } from "@/features/alarm/model";
import { useDeviceAlarmRulesQuery } from "@/features/alarm/queries";
import { alarmRepository } from "@/features/alarm/repository";
import { DurationField } from "@/features/alarm/ui/duration-field";
import { SilenceWarning } from "@/features/alarm/ui/silence-warning";
import { useSeverityName } from "@/features/alarm/use-severity-name";
import { deviceTitle, readingInterval } from "@/features/device/model";
import { useDeviceMeasurementsQuery, useDeviceTelemetryVariantsQuery } from "@/features/device/queries";
import { useMeasurementName } from "@/hooks/use-measurement-name";
import { readApiError, withReason } from "@/lib/api-errors";
import { dialogActionsClass } from "@/lib/dialog-actions";
import { isChartableMeasurement } from "@/lib/measurement";
import { routes } from "@/router";

/** No channel is called this: they all have a dot. */
const WHOLE_DEVICE = "device";

type Detector = AlarmRule["detector"];
const CHANNEL_DETECTORS = ["range", "flat_value", "completeness"] as const satisfies ReadonlyArray<Detector>;

const ALERT_WHEN = defineMessages({
  range: { id: "feature.alarm.ruleDialog.when.range", defaultMessage: "It goes past a limit" },
  flat_value: { id: "feature.alarm.ruleDialog.when.flatValue", defaultMessage: "It stays at the same value" },
  completeness: { id: "feature.alarm.ruleDialog.when.completeness", defaultMessage: "Readings are missing" },
  absence: { id: "feature.alarm.ruleDialog.when.absence", defaultMessage: "The device goes silent" },
});

export type AlarmRuleDialogProps = {
  /** Those an alarm can be set on. Nothing is read from a blocked one, so it can't alarm. */
  devices: ReadonlyArray<DeviceRead>;
  /** The alarm to change. Without it, the dialog makes a new one. */
  rule?: AlarmRule;
  /** The channel a new alarm starts on. */
  channel?: string;
  onClose: () => void;
};

/** Creates or changes one alarm. What it watches is picked first, as the rest depends on it, and is fixed afterwards. */
export function AlarmRuleDialog({ devices, rule, channel = "", onClose }: AlarmRuleDialogProps): ReactElement {
  const { formatMessage } = useIntl();
  const measurementName = useMeasurementName();
  const severityName = useSeverityName();
  const allowed = devices.filter((candidate) => candidate.is_allowed);
  const [deviceUuid, setDeviceUuid] = useState(rule?.device_uuid ?? (allowed.length === 1 ? allowed[0]!.uuid : ""));
  const [watched, setWatched] = useState(rule ? (rule.channel ?? WHOLE_DEVICE) : channel);
  const [channelDetector, setChannelDetector] = useState<Detector>("range");
  // What the person typed; until then a new alarm waits the suggested time, and an old one keeps its own.
  const [typedDuration, setTypedDuration] = useState<number | null>();
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const device = (rule ? devices : allowed).find((candidate) => candidate.uuid === deviceUuid);
  const measurements = useDeviceMeasurementsQuery(deviceUuid, Boolean(device));
  const variants = useDeviceTelemetryVariantsQuery(deviceUuid, Boolean(device));
  const rules = useDeviceAlarmRulesQuery(deviceUuid, Boolean(device) && !rule);
  const channels = (measurements.data ?? [])
    .map((row) => row.measurement_type)
    .filter(isChartableMeasurement)
    .map((type) => ({ value: type.channel, label: measurementName(type.channel, type.display_name) }))
    .sort((a, b) => a.label.localeCompare(b.label));

  const detector = rule?.detector ?? (watched === WHOLE_DEVICE ? "absence" : watched ? channelDetector : undefined);
  const row = measurements.data?.find(({ measurement_type: type }) => type.channel === watched);
  const type = rule?.measurement_type ?? row?.measurement_type;
  const unit = formatUnit(type?.native_unit);
  const watchedName =
    watched === WHOLE_DEVICE
      ? formatMessage({ id: "page.alarms.list.wholeDevice", defaultMessage: "Whole device" })
      : measurementName(watched, type?.display_name);
  const variant = variants.data?.find(({ telemetry_variant: { id } }) => id === row?.telemetry_variant_id);
  // A computed channel is read as often as what it is made from, which only the server works out.
  const neverChecked =
    detector === "completeness" &&
    row !== undefined &&
    !row.produced_by &&
    variants.data !== undefined &&
    readingInterval(device, variant?.telemetry_variant) === null;
  const siblings = rules.data?.filter((other) => (other.channel ?? WHOLE_DEVICE) === watched).length ?? 0;

  const timed = detector === "absence" || detector === "flat_value";
  // Set once per selection: the field shows its first value, even if the device's settings change meanwhile.
  const selection = `${deviceUuid}:${watched}:${detector}`;
  const [start, setStart] = useState({ selection: "", seconds: 0 });
  if (start.selection !== selection) {
    setStart({ selection, seconds: rule?.duration_seconds ?? suggestedDuration(detector ?? "", device) });
  }
  const duration = typedDuration === undefined ? start.seconds : typedDuration;

  const onError = (failure: unknown) => setFieldErrors(readApiError(failure).fields);
  const create = useMutation({ ...alarmRepository.create(), onError });
  const update = useMutation({ ...alarmRepository.update(), onError });
  const { error, isPending } = rule ? update : create;
  // An alarm being changed says which device it is on, even if the list of devices doesn't have it yet.
  const canSave = Boolean((rule || device) && detector);

  function startOver() {
    setTypedDuration(undefined);
    setFieldErrors({});
    create.reset();
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!canSave || !detector) {
      return;
    }
    const form = new FormData(event.currentTarget);
    const limit = (name: string) => {
      const typed = String(form.get(name) ?? "");
      return typed === "" ? null : Number(typed);
    };
    const [min, max] = [limit("valid_min"), limit("valid_max")];
    // Limits copied from the previous settings can be crossed, which must not stop a new name.
    const newLimits = detector === "range" && !(rule && min === rule.valid_min && max === rule.valid_max);
    const errors: Record<string, string> = {};
    if (newLimits && min === null && max === null) {
      errors.valid_max = formatMessage({
        id: "feature.alarm.ruleDialog.limitRequired",
        defaultMessage: "Fill in at least one limit.",
      });
    } else if (newLimits && min !== null && max !== null && min >= max) {
      errors.valid_max = formatMessage({
        id: "feature.alarm.ruleDialog.limitsCrossed",
        defaultMessage: "This must be higher than the other limit.",
      });
    }
    if (timed && (duration === null || duration < DURATION_LIMITS.min || duration > DURATION_LIMITS.max)) {
      errors.duration_seconds = formatMessage({
        id: "feature.alarm.ruleDialog.durationRange",
        defaultMessage: "Between 1 minute and 30 days.",
      });
    }
    setFieldErrors(errors);
    if (Object.keys(errors).length) {
      return;
    }
    const data = {
      name: String(form.get("name") ?? "").trim(),
      severity: form.get("severity") as AlarmRule["severity"],
      ...(newLimits ? { valid_min: min, valid_max: max } : {}),
      ...(timed && !(rule && duration === rule.duration_seconds) ? { duration_seconds: duration } : {}),
    };
    // Passed here, it is skipped once this dialog is gone, so it can't close one opened since.
    const onSaved = { onSuccess: onClose };
    if (rule) {
      update.mutate({ deviceUuid, ruleId: rule.id, data }, onSaved);
    } else {
      create.mutate(
        {
          deviceUuid,
          data: { ...data, detector, ...(watched === WHOLE_DEVICE ? {} : { channel: watched }) },
        },
        onSaved,
      );
    }
  }

  const withUnit = (label: string) => (unit ? `${label} (${unit})` : label);
  const deviceLabel = formatMessage({ id: "feature.alarm.newDialog.device", defaultMessage: "Device" });
  const watchLabel = formatMessage({ id: "feature.alarm.newDialog.watch", defaultMessage: "What to watch" });
  const whenLabel = formatMessage({ id: "feature.alarm.ruleDialog.when", defaultMessage: "Alert when" });

  return (
    <Modal
      title={
        rule
          ? formatMessage({ id: "feature.alarm.ruleDialog.editTitle", defaultMessage: "Edit alarm" })
          : formatMessage({ id: "feature.alarm.newDialog.title", defaultMessage: "New alarm" })
      }
      description={
        rule
          ? undefined
          : formatMessage({
              id: "feature.alarm.newDialog.description",
              defaultMessage: "Watch a channel, or a whole device for silence.",
            })
      }
      onClose={onClose}
    >
      <form className="flex flex-col gap-5" onSubmit={onSubmit} noValidate>
        <FieldGroup>
          {rule ? (
            <dl className="grid gap-3 sm:grid-cols-2">
              <DetailItem label={deviceLabel} value={device ? deviceTitle(device) : ""} />
              <DetailItem label={watchLabel} value={watchedName} />
              <DetailItem label={whenLabel} value={formatMessage(ALERT_WHEN[rule.detector])} />
            </dl>
          ) : (
            <>
              <FormField
                id="alarm-device"
                label={deviceLabel}
                hint={
                  allowed.length < devices.length
                    ? formatMessage({
                        id: "feature.alarm.newDialog.blockedHint",
                        defaultMessage: "Blocked devices aren't listed.",
                      })
                    : undefined
                }
              >
                <FormSelect
                  id="alarm-device"
                  name="device"
                  items={allowed
                    .map((candidate) => ({ value: candidate.uuid, label: deviceTitle(candidate) }))
                    .sort((a, b) => a.label.localeCompare(b.label))}
                  value={deviceUuid}
                  onValueChange={(next) => {
                    setDeviceUuid(next);
                    setWatched("");
                    startOver();
                  }}
                  placeholder={formatMessage({
                    id: "feature.alarm.newDialog.devicePlaceholder",
                    defaultMessage: "Choose a device",
                  })}
                  disabled={isPending}
                />
              </FormField>
              <FormField id="alarm-channel" label={watchLabel} error={fieldErrors.channel}>
                <FormSelect
                  id="alarm-channel"
                  name="channel"
                  items={[
                    ...channels,
                    {
                      value: WHOLE_DEVICE,
                      label: formatMessage({
                        id: "feature.alarm.newDialog.wholeDevice",
                        defaultMessage: "The whole device, for silence",
                      }),
                    },
                  ]}
                  value={watched}
                  onValueChange={(next) => {
                    setWatched(next);
                    startOver();
                  }}
                  placeholder={formatMessage({
                    id: "feature.alarm.newDialog.watchPlaceholder",
                    defaultMessage: "Choose a channel or the whole device",
                  })}
                  disabled={!device || measurements.isLoading || isPending}
                />
              </FormField>
              <LoadError query={measurements}>
                {formatMessage({
                  id: "feature.alarm.newDialog.channelsError",
                  defaultMessage: "Its channels didn't load.",
                })}
              </LoadError>
              {device && siblings ? (
                <p className="text-body-regular text-text-secondary">
                  {formatMessage(
                    {
                      id: "feature.alarm.ruleDialog.existing",
                      defaultMessage: "{count, plural, one {It already has # alarm.} other {It already has # alarms.}}",
                    },
                    { count: siblings },
                  )}{" "}
                  <Link
                    to={routes.alarms}
                    search={{
                      mesh: device.mesh_id,
                      tab: "configured",
                      device: `is:${deviceTitle(device)}`,
                      channel: `is:${watchedName}`,
                    }}
                    onClick={onClose}
                    className="rounded-full text-text-primary underline underline-offset-2 outline-hidden focus-visible:ring-2 focus-visible:ring-border-focus-ring"
                  >
                    {formatMessage({ id: "feature.alarm.ruleDialog.seeExisting", defaultMessage: "View alarms" })}
                  </Link>
                </p>
              ) : null}
              {detector && detector !== "absence" ? (
                <FormField id="alarm-when" label={whenLabel} error={fieldErrors.detector}>
                  <FormSelect
                    id="alarm-when"
                    name="detector"
                    items={CHANNEL_DETECTORS.map((value) => ({ value, label: formatMessage(ALERT_WHEN[value]) }))}
                    value={detector}
                    onValueChange={(next) => {
                      setChannelDetector(next as Detector);
                      startOver();
                    }}
                    disabled={isPending}
                  />
                </FormField>
              ) : null}
            </>
          )}
          {detector === "range" ? (
            <div key={watched} className="flex flex-col gap-2">
              <div className="grid grid-cols-2 gap-3">
                <FormField
                  id="alarm-max"
                  label={withUnit(formatMessage({ id: "feature.alarm.ruleDialog.above", defaultMessage: "Above" }))}
                  error={fieldErrors.valid_max}
                >
                  <FormNumber id="alarm-max" name="valid_max" step="any" defaultValue={rule?.valid_max ?? undefined} />
                </FormField>
                <FormField
                  id="alarm-min"
                  label={withUnit(formatMessage({ id: "feature.alarm.ruleDialog.below", defaultMessage: "Below" }))}
                  error={fieldErrors.valid_min}
                >
                  <FormNumber id="alarm-min" name="valid_min" step="any" defaultValue={rule?.valid_min ?? undefined} />
                </FormField>
              </div>
              {fieldErrors.valid_max ? null : (
                <p className="text-caption-1-regular text-text-tertiary">
                  {formatMessage({ id: "feature.alarm.ruleDialog.limitsHint", defaultMessage: "Fill in one or both." })}
                </p>
              )}
            </div>
          ) : null}
          {timed ? (
            <div className="flex flex-col gap-2">
              <DurationField
                key={selection}
                id="alarm-duration"
                label={formatMessage({ id: "feature.alarm.ruleDialog.duration", defaultMessage: "For at least" })}
                defaultSeconds={start.seconds}
                error={fieldErrors.duration_seconds}
                onChange={setTypedDuration}
              />
              {detector === "absence" &&
              duration !== null &&
              device?.publish_interval_seconds &&
              duration < device.publish_interval_seconds ? (
                <SilenceWarning silenceSeconds={duration} publishSeconds={device.publish_interval_seconds} />
              ) : null}
            </div>
          ) : null}
          {neverChecked ? (
            <p role="status" className="text-body-regular text-status-yellow-text">
              {formatMessage({
                id: "feature.alarm.ruleDialog.noInterval",
                defaultMessage: "This can't be checked until the device's settings say how often it reads.",
              })}
            </p>
          ) : null}
          {detector ? (
            <>
              <FormField
                id="alarm-severity"
                label={formatMessage({ id: "page.alarms.list.columns.severity", defaultMessage: "Severity" })}
                hint={formatMessage({
                  id: "feature.alarm.ruleDialog.severityHint",
                  defaultMessage: "Critical alarms are emailed at once. Warnings can wait for the summary.",
                })}
                error={fieldErrors.severity}
              >
                <FormSelect
                  id="alarm-severity"
                  name="severity"
                  items={(["warning", "critical"] as const).map((value) => ({ value, label: severityName(value) }))}
                  defaultValue={rule?.severity ?? "warning"}
                />
              </FormField>
              <FormField
                id="alarm-name"
                label={formatMessage({ id: "feature.alarm.ruleDialog.name", defaultMessage: "Name (optional)" })}
                hint={formatMessage({
                  id: "feature.alarm.ruleDialog.nameHint",
                  defaultMessage: "Shown in the history and in emails.",
                })}
                error={fieldErrors.name}
              >
                <Input id="alarm-name" name="name" maxLength={80} autoComplete="off" defaultValue={rule?.name} />
              </FormField>
            </>
          ) : null}
        </FieldGroup>
        {error ? (
          <ErrorCopy>
            {withReason(
              formatMessage({
                id: "feature.alarm.ruleDialog.error",
                defaultMessage: "The alarm was not saved. Try again.",
              }),
              error,
            )}
          </ErrorCopy>
        ) : null}
        <div className={dialogActionsClass}>
          <Button type="button" variant="secondary" size="xs" onClick={onClose}>
            {formatMessage({ id: "feature.alarm.ruleDialog.cancel", defaultMessage: "Cancel" })}
          </Button>
          <Button type="submit" size="xs" disabled={!canSave || isPending}>
            {isPending
              ? formatMessage({ id: "feature.alarm.ruleDialog.saving", defaultMessage: "Saving" })
              : rule
                ? formatMessage({ id: "feature.alarm.ruleDialog.save", defaultMessage: "Save alarm" })
                : formatMessage({ id: "feature.alarm.ruleDialog.create", defaultMessage: "Create alarm" })}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
