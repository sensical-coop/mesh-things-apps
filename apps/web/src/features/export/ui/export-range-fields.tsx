import { EXPORT_MAX_DAYS, daysInRange, rangeProblem } from "@mtt/domain/export/Export";
import { RangeProblem } from "@mtt/domain/export/status";
import { Button } from "@mtt/ui/vendor/boardui/base/buttons/button";
import { Input } from "@mtt/ui/vendor/shadcn/input";
import { RiCheckLine } from "@remixicon/react";
import type { ReactElement, Ref } from "react";
import { useIntl } from "react-intl";
import { FormField } from "@/components/form/form-field";
import type { ExportRange } from "@/features/export/model";
import { lastDays, utcToday } from "@/lib/time";

const PRESET_DAYS = [7, 30, 90, 365];

export type ExportRangeFieldsProps = {
  idPrefix: string;
  value: ExportRange;
  onChange: (value: ExportRange) => void;
  /** Offers the last week, month, quarter and year in one press. */
  presets?: boolean;
  /** The first day's input, for a caller that moves focus there. */
  startRef?: Ref<HTMLInputElement>;
};

export function ExportRangeFields({
  idPrefix,
  value,
  onChange,
  presets,
  startRef,
}: ExportRangeFieldsProps): ReactElement {
  const { formatMessage } = useIntl();
  const problem = rangeProblem(value.start, value.stop);
  const today = utcToday();
  const hint =
    problem === RangeProblem.Reversed
      ? formatMessage({ id: "feature.export.range.reversed", defaultMessage: "The last day comes before the first." })
      : problem === RangeProblem.TooLong
        ? formatMessage(
            {
              id: "feature.export.range.tooLong",
              defaultMessage: "{count, number} days selected. A download covers at most {max} days.",
            },
            { count: daysInRange(value.start, value.stop), max: EXPORT_MAX_DAYS },
          )
        : problem === null
          ? formatMessage(
              {
                id: "feature.export.range.count",
                defaultMessage: "{count, plural, one {# day} other {# days}} (UTC), up to {max}.",
              },
              { count: daysInRange(value.start, value.stop), max: EXPORT_MAX_DAYS },
            )
          : undefined;
  return (
    <div className="flex flex-col gap-1.5">
      {presets ? (
        <div role="group" aria-labelledby={`${idPrefix}-days`} className="mb-1.5 flex flex-wrap gap-1.5">
          <span id={`${idPrefix}-days`} className="w-full text-caption-1-medium text-text-secondary">
            {formatMessage({ id: "feature.export.range.presets", defaultMessage: "Days (UTC)" })}
          </span>
          {PRESET_DAYS.map((days) => {
            const range = lastDays(days);
            const pressed = range.start === value.start && range.stop === value.stop;
            return (
              <Button
                key={days}
                type="button"
                size="xs"
                variant="secondary"
                aria-pressed={pressed}
                leadingIcon={pressed ? RiCheckLine : undefined}
                onClick={() => onChange(range)}
              >
                {formatMessage(
                  { id: "feature.export.range.lastDays", defaultMessage: "Last {days, number} days" },
                  { days },
                )}
              </Button>
            );
          })}
        </div>
      ) : null}
      <div className="grid gap-3 sm:grid-cols-2">
        <FormField
          id={`${idPrefix}-start`}
          label={formatMessage({ id: "feature.export.range.start", defaultMessage: "First day" })}
        >
          <Input
            id={`${idPrefix}-start`}
            ref={startRef}
            type="date"
            required
            max={today}
            value={value.start}
            onChange={(event) => onChange({ ...value, start: event.target.value })}
          />
        </FormField>
        <FormField
          id={`${idPrefix}-stop`}
          label={formatMessage({ id: "feature.export.range.stop", defaultMessage: "Last day" })}
        >
          <Input
            id={`${idPrefix}-stop`}
            type="date"
            required
            max={today}
            value={value.stop}
            onChange={(event) => onChange({ ...value, stop: event.target.value })}
          />
        </FormField>
      </div>
      {hint ? (
        <p
          className={
            problem ? "text-caption-1-regular text-text-error-primary" : "text-caption-1-regular text-text-tertiary"
          }
          role={problem ? "alert" : undefined}
        >
          {hint}
        </p>
      ) : null}
    </div>
  );
}
