import { useState } from "react";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { FormField } from "@/components/form/form-field";
import { FormNumber } from "@/components/form/form-number";
import { FormSelect } from "@/components/form/form-select";
import { DURATION_UNITS, splitDuration } from "@/features/alarm/model";
import type { DurationUnit } from "@/features/alarm/model";

export type DurationFieldProps = {
  id: string;
  label: string;
  defaultSeconds: number;
  error?: string;
  /** Only when the person changes it: what is shown can be rounded. */
  onChange: (seconds: number | null) => void;
};

export function DurationField({ id, label, defaultSeconds, error, onChange }: DurationFieldProps): ReactElement {
  const { formatMessage } = useIntl();
  const [shown, setShown] = useState<{ value: number | null; unit: DurationUnit }>(() => splitDuration(defaultSeconds));
  const change = (next: { value: number | null; unit: DurationUnit }) => {
    setShown(next);
    onChange(next.value === null ? null : Math.round(next.value * DURATION_UNITS[next.unit]));
  };
  return (
    <div className="grid grid-cols-2 gap-3">
      <FormField id={id} label={label} error={error}>
        <FormNumber
          id={id}
          name="duration"
          defaultValue={shown.value ?? undefined}
          min={0}
          onValueChange={(value) => change({ ...shown, value })}
        />
      </FormField>
      <FormField id={`${id}-unit`} label={formatMessage({ id: "feature.alarm.duration.unit", defaultMessage: "Unit" })}>
        <FormSelect
          id={`${id}-unit`}
          name="duration-unit"
          items={[
            {
              value: "minutes",
              label: formatMessage({ id: "feature.alarm.duration.minutes", defaultMessage: "Minutes" }),
            },
            { value: "hours", label: formatMessage({ id: "feature.alarm.duration.hours", defaultMessage: "Hours" }) },
            { value: "days", label: formatMessage({ id: "feature.alarm.duration.days", defaultMessage: "Days" }) },
          ]}
          value={shown.unit}
          onValueChange={(unit) => change({ ...shown, unit: unit as DurationUnit })}
        />
      </FormField>
    </div>
  );
}
