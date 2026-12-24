import { useLocale } from "@mtt/features/locale/use-locale";
import { useIsMobile } from "@mtt/ui/hooks/use-mobile";
import { cx } from "@mtt/ui/utils/cx";
import { Button } from "@mtt/ui/vendor/boardui/base/buttons/button";
import { Popover, PopoverContent, PopoverTrigger } from "@mtt/ui/vendor/shadcn/popover";
import { Spinner } from "@mtt/ui/vendor/shadcn/spinner";
import { RiCalendarLine } from "@remixicon/react";
import { lazy, Suspense, useState } from "react";
import type { ReactElement } from "react";
import type { DateRange } from "react-day-picker";
import { useIntl } from "react-intl";
import {
  CHART_RANGE_PRESETS,
  countDays,
  customRangeFromDays,
  customRangeSelection,
  formatCustomRangeLabel,
  localZoneLabel,
} from "./chart-range";
import type { DeviceChartRange } from "./chart-range";
import { RangeRow } from "./range-row";

// The calendar (react-day-picker + date-fns) only shows in the open popover: its own chunk,
// fetched as soon as the trigger is hovered, focused or touched.
const loadCalendar = () => import("./chart-range-calendar");
const ChartRangeCalendar = lazy(() =>
  loadCalendar().then(({ ChartRangeCalendar }) => ({ default: ChartRangeCalendar })),
);

type DeviceChartRangePickerProps = {
  value: DeviceChartRange;
  onChange: (range: DeviceChartRange) => void;
};

export function DeviceChartRangePicker({ value, onChange }: DeviceChartRangePickerProps): ReactElement {
  const { formatMessage } = useIntl();
  const [locale] = useLocale();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<DateRange | undefined>();
  // The day under the pointer or the keyboard focus, which would end a range that has only its first day.
  const [reach, setReach] = useState<Date | undefined>();
  const isMobile = useIsMobile();

  function onOpenChange(next: boolean) {
    // Each opening starts from the range on screen, not from an abandoned edit.
    if (next) {
      setDraft(customRangeSelection(value));
      setReach(undefined);
    }
    setOpen(next);
  }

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
    if (!draft?.from) {
      return;
    }
    onChange(customRangeFromDays(draft.from, draft.to ?? draft.from, new Date(), locale));
    setOpen(false);
  }

  const presetMatch =
    value.kind === "preset" ? CHART_RANGE_PRESETS.find((preset) => preset.start === value.start) : undefined;
  const displayLabel = presetMatch
    ? formatMessage({ id: presetMatch.messageId, defaultMessage: presetMatch.label })
    : value.label;

  const first = draft?.from;
  const last = draft?.to ?? reach ?? first;
  const picking = first !== undefined && !draft?.to;
  const shown = first && last ? (first <= last ? { from: first, to: last } : { from: last, to: first }) : undefined;
  const shownLabel = shown ? formatCustomRangeLabel(shown.from, shown.to, locale) : null;
  const shownLength = shown
    ? formatMessage(
        {
          id: "page.devices.detail.chartRange.length",
          defaultMessage: "{count, plural, one {# day} other {# days}} · {zone}",
        },
        { count: countDays(shown.from, shown.to), zone: localZoneLabel(shown.to, locale) },
      )
    : null;

  return (
    <Popover open={open} onOpenChange={onOpenChange}>
      <PopoverTrigger
        render={
          <Button
            type="button"
            size="xs"
            variant="secondary"
            leadingIcon={RiCalendarLine}
            className="max-w-full"
            onPointerEnter={() => void loadCalendar()}
            onFocus={() => void loadCalendar()}
          >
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
            <Suspense fallback={<Spinner className="mx-auto my-24 block size-5 text-foreground-icon-tertiary" />}>
              <ChartRangeCalendar
                locale={locale}
                months={isMobile ? 1 : 2}
                selected={draft}
                onSelect={setDraft}
                preview={picking ? shown : undefined}
                reach={reach}
                onReach={setReach}
              />
            </Suspense>
            <div className="flex items-center justify-between gap-3">
              {/* A set width: the text grows with the range, and the popover would grow with it. */}
              <div className="w-40 min-w-0 grow text-caption-1-regular text-text-secondary tabular-nums">
                <p className={cx("truncate", shown && !picking && "text-text-primary")}>
                  {shownLabel ??
                    formatMessage({
                      id: "page.devices.detail.chartRange.pickDays",
                      defaultMessage: "Pick the first and last day",
                    })}
                </p>
                {shownLength ? <p className="truncate text-text-tertiary">{shownLength}</p> : null}
                {/* Only a finished range is announced, not every day the pointer crosses. */}
                <p className="sr-only" aria-live="polite">
                  {shown && !picking ? `${shownLabel}, ${shownLength}` : null}
                </p>
              </div>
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
