import type { Locale } from "@mtt/features/locale/locale";
import { Calendar } from "@mtt/ui/vendor/shadcn/calendar";
import type { ReactElement } from "react";
import type { DateRange } from "react-day-picker";
import { enUS } from "react-day-picker/locale/en-US";
import { es } from "react-day-picker/locale/es";

const CALENDAR_LOCALES = { en: enUS, es };

export type ChartRangeCalendarProps = {
  locale: Locale;
  months: 1 | 2;
  selected: DateRange | undefined;
  onSelect: (range: DateRange | undefined) => void;
  /** The range a second pick would make, while there is only a first. */
  preview: { from: Date; to: Date } | undefined;
  reach: Date | undefined;
  onReach: (day: Date) => void;
};

/** The days of a custom range, up to today: the first pick starts it, the second ends it. */
export function ChartRangeCalendar({
  locale,
  months,
  selected,
  onSelect,
  preview,
  reach,
  onReach,
}: ChartRangeCalendarProps): ReactElement {
  const today = new Date();
  const end = selected?.to ?? selected?.from ?? today;
  return (
    <Calendar
      mode="range"
      // A pick on a finished range starts a new one; it used to stretch or shrink the old.
      resetOnSelect
      selected={selected}
      onSelect={onSelect}
      // The month the range ends in goes last.
      defaultMonth={new Date(end.getFullYear(), end.getMonth() - (months - 1), 1)}
      endMonth={today}
      disabled={{ after: today }}
      locale={CALENDAR_LOCALES[locale]}
      weekStartsOn={1}
      numberOfMonths={months}
      // Every month is six weeks tall, so the popover never changes height.
      fixedWeeks
      showOutsideDays={false}
      modifiers={{
        preview: preview ?? false,
        reach: preview && reach ? reach : false,
        edge: [selected?.from ?? false, selected?.to ?? false],
      }}
      modifiersClassNames={{
        // The band behind the first day waits for the last one; until then the preview draws it.
        preview: "rounded-none bg-muted/60 after:hidden",
        reach: "[&>button]:ring-1 [&>button]:ring-border-focus-ring [&>button]:ring-inset",
        // The button's own hover would unfill the day that was just picked, still under the pointer.
        edge: "[&>button[data-slot]:hover]:bg-primary [&>button[data-slot]:hover]:text-primary-foreground",
      }}
      onDayMouseEnter={(day, { disabled }) => {
        if (!disabled) {
          onReach(day);
        }
      }}
      onDayFocus={(day, { disabled }) => {
        if (!disabled) {
          onReach(day);
        }
      }}
      className="bg-transparent p-0"
      classNames={{
        // The footer row is wider than a fit calendar; stretch the grid to the column so they end together.
        root: "w-full",
        weekday: "flex-1 rounded-(--cell-radius) text-caption-1-regular text-text-tertiary select-none",
        caption_label: "text-body-medium text-text-primary select-none",
      }}
    />
  );
}
