import { Calendar } from "@mtt/ui/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@mtt/ui/components/ui/popover";
import { Button } from "@mtt/ui/components/base/buttons/button";
import { RiCalendarLine } from "@remixicon/react";
import { type ReactElement, useEffect, useState } from "react";
import type { DateRange } from "react-day-picker";
import { useIntl } from "react-intl";
import { useLocale } from "@mtt/ui/hooks/use-locale";
import {
  CHART_RANGE_PRESETS,
  type DeviceChartRange,
  customRangeFromDays,
  customRangeSelection,
  formatCustomRangeLabel,
} from "./chart-range";
import { RangeRow } from "./range-row";

type DeviceChartRangePickerProps = {
  value: DeviceChartRange;
  onChange: (range: DeviceChartRange) => void;
};

export function DeviceChartRangePicker({ value, onChange }: DeviceChartRangePickerProps): ReactElement {
  const { formatMessage } = useIntl();
  const [locale] = useLocale();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<DateRange | undefined>();

  useEffect(() => {
    if (open) setDraft(customRangeSelection(value));
  }, [open, value]);

  function applyPreset(preset: (typeof CHART_RANGE_PRESETS)[number]) {
    onChange({
      kind: "preset",
      label: preset.label,
      start: preset.start,
      spanMs: preset.spanMs,
    });
    setOpen(false);
  }

  function applyCustom() {
    if (!draft?.from) return;
    onChange(customRangeFromDays(draft.from, draft.to ?? draft.from, new Date(), locale));
    setOpen(false);
  }

  const presetMatch =
    value.kind === "preset" ? CHART_RANGE_PRESETS.find((preset) => preset.start === value.start) : undefined;
  const displayLabel = presetMatch
    ? formatMessage({ id: presetMatch.messageId, defaultMessage: presetMatch.label })
    : value.label;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        render={
          <Button type="button" size="xs" variant="secondary" leadingIcon={RiCalendarLine} className="max-w-full">
            <span className="truncate">{displayLabel}</span>
          </Button>
        }
      />
      <PopoverContent
        className="oa-squircle w-auto gap-0 border border-separator-border bg-background-primary-default p-1 text-text-primary shadow-dropdown"
        align="end"
        sideOffset={4}
      >
        {/* Presets sit in the grey inset; the calendar stays on white so its range band shows. */}
        <div className="flex flex-col gap-1 sm:flex-row">
          <div
            className="oa-squircle-inset flex min-w-44 flex-col gap-0.5 bg-background-secondary-default p-1"
            role="group"
            aria-label={formatMessage({
              id: "page.devices.detail.chartRange.quickRange",
              defaultMessage: "Quick range",
            })}
          >
            {CHART_RANGE_PRESETS.map((preset) => (
              <RangeRow
                key={preset.start}
                selected={value.kind === "preset" && value.start === preset.start}
                onClick={() => applyPreset(preset)}
              >
                {formatMessage({ id: preset.messageId, defaultMessage: preset.label })}
              </RangeRow>
            ))}
          </div>
          <div className="flex flex-col gap-3 p-3">
            <Calendar
              mode="range"
              selected={draft}
              onSelect={setDraft}
              defaultMonth={draft?.to ?? draft?.from}
              disabled={{ after: new Date() }}
              weekStartsOn={1}
              numberOfMonths={1}
              className="bg-transparent p-0"
              classNames={{
                // The footer row is wider than a fit calendar; stretch the grid to the column so they end together.
                root: "w-full",
                weekday: "flex-1 rounded-(--cell-radius) text-caption-1-regular text-text-tertiary select-none",
                caption_label: "text-body-medium text-text-primary select-none",
              }}
            />
            <div className="flex items-center justify-between gap-3">
              <p className="min-w-0 truncate tabular-nums text-caption-1-regular text-text-secondary" aria-live="polite">
                {draft?.from
                  ? formatCustomRangeLabel(draft.from, draft.to ?? draft.from, locale)
                  : formatMessage({ id: "page.devices.detail.chartRange.pickDays", defaultMessage: "Pick the first and last day" })}
              </p>
              <Button type="button" size="xs" className="shrink-0" disabled={!draft?.from} onClick={applyCustom}>
                {formatMessage({ id: "page.devices.detail.chartRange.applyDates", defaultMessage: "Apply dates" })}
              </Button>
            </div>
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}
