import { useState } from "react";
import type { ReactElement } from "react";
import { FormField } from "@/components/form/form-field";
import { FormNumber } from "@/components/form/form-number";
import { useFormatters } from "@/hooks/use-formatters";

type IntervalSecondsFieldProps = {
  id: string;
  name: string;
  label: string;
  hint: string;
  defaultValue: number | null;
  error?: string;
  onChange?: (seconds: number | null) => void;
};

export function IntervalSecondsField({
  id,
  name,
  label,
  hint,
  defaultValue,
  error,
  onChange,
}: IntervalSecondsFieldProps): ReactElement {
  const { formatSecondsAsHms } = useFormatters();
  const [seconds, setSeconds] = useState(defaultValue);
  return (
    <FormField id={id} label={label} hint={hint} error={error}>
      <div className="flex items-center">
        <div className="min-w-0 flex-1">
          <FormNumber
            id={id}
            name={name}
            min={0}
            defaultValue={defaultValue ?? undefined}
            onValueChange={(value) => {
              setSeconds(value);
              onChange?.(value);
            }}
          />
        </div>
        <p
          className="shrink-0 text-caption-1-regular whitespace-nowrap text-text-tertiary tabular-nums not-empty:ms-3"
          aria-live="polite"
        >
          {seconds ? formatSecondsAsHms(seconds) : null}
        </p>
      </div>
    </FormField>
  );
}
