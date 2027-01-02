"use client";
// beui.dev/charts/heat-calendar

import { Tooltip as TooltipPrimitive } from "@base-ui/react/tooltip";
import { useId, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { cn } from "@mtt/ui/utils";

// House edits: one file; counts by UTC date instead of 0..1 intensities, so any day with something is never drawn as
// empty; as many weeks as fit; one Tab stop with arrow keys; a span of dates as the selection; CSS transitions instead
// of a spring per cell, as a year is 371 of them; days before the record starts told apart from days with nothing;
// `labels` come from react-intl and the tooltip is ours.

/** How much of the hue each level takes. The first is a day with nothing. */
const STEPS = [0, 24, 46, 70, 94] as const;
/** A cell and the gap to the next. With a finger, 24 px between centres: what it needs. */
const SIZES = { fine: { cell: 10, gap: 3 }, coarse: { cell: 20, gap: 4 } } as const;
const DAYS = [0, 1, 2, 3, 4, 5, 6] as const;
const MAX_WEEKS = 53;
/** How far a cell rises when it is the one under the pointer, its neighbour, or two away. */
const LIFT = [1.3, 1.08, 1.03];
const DAY_MS = 86_400_000;

/** UTC days, `YYYY-MM-DD`, both included. */
export type HeatCalendarSpan = { start: string; stop: string };

export type HeatCalendarLabels = {
  count: (count: number) => string;
  /** Said of a day before `since`. */
  noRecord: string;
  less: string;
  more: string;
  /** Names the legend's button that leaves only the days of a level lit. */
  level: (level: number) => string;
};

export type HeatCalendarProps = {
  /** Names the calendar. */
  label: string;
  /** By UTC day. A day left out had nothing. */
  counts: ReadonlyMap<string, number>;
  /** The first day there is a record of. */
  since: string;
  /** The last day drawn. */
  today: string;
  value: HeatCalendarSpan | null;
  onChange: (span: HeatCalendarSpan | null) => void;
  locale: string;
  labels: HeatCalendarLabels;
  className?: string;
};

const numberOf = (day: string): number => Date.parse(day) / DAY_MS;
const dayOf = (number: number): string => new Date(number * DAY_MS).toISOString().slice(0, 10);

/**
 * The level, 1 to 4, of each count above zero: in which quarter of the days with something it falls. One very bad day
 * then doesn't leave the rest looking empty.
 */
export function heatLevels(counts: Iterable<number>): (count: number) => number {
  const sorted = [...counts].filter((count) => count > 0).sort((a, b) => a - b);
  const limits = [0.25, 0.5, 0.75].map((part) => sorted[Math.ceil(sorted.length * part) - 1] ?? 0);
  return (count) => (count > 0 ? 1 + limits.filter((limit) => count > limit).length : 0);
}

const fillOf = (level: number): string =>
  level === 0
    ? "color-mix(in srgb, var(--ink) 6%, transparent)"
    : `color-mix(in srgb, var(--oa-primary) ${STEPS[level]}%, transparent)`;

/** Weeks of activity, Monday first, as strengths of one hue. A click picks a day and a second one the span to it. */
export function HeatCalendar({
  label,
  counts,
  since,
  today,
  value,
  onChange,
  locale,
  labels,
  className,
}: HeatCalendarProps) {
  const id = useId();
  const gridRef = useRef<HTMLDivElement>(null);
  const [weeks, setWeeks] = useState(MAX_WEEKS);
  const [{ cell, gap }, setSize] = useState<{ cell: number; gap: number }>(SIZES.fine);
  const [hovered, setHovered] = useState<number | null>(null);
  const [focused, setFocused] = useState<number | null>(null);
  const [tabStop, setTabStop] = useState<number | null>(null);
  const [level, setLevel] = useState<number | null>(null);
  const [hinted, setHinted] = useState(true);

  useLayoutEffect(() => {
    const grid = gridRef.current;
    if (!grid) return;
    const measure = () => {
      const width = grid.clientWidth;
      if (!width) return;
      const size = window.matchMedia("(pointer: coarse)").matches ? SIZES.coarse : SIZES.fine;
      setSize(size);
      setWeeks(Math.max(1, Math.min(MAX_WEEKS, Math.floor((width + size.gap) / (size.cell + size.gap)))));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(grid);
    return () => observer.disconnect();
  }, []);

  const formats = useMemo(() => {
    const format = (options: Intl.DateTimeFormatOptions) =>
      new Intl.DateTimeFormat(locale, { timeZone: "UTC", ...options });
    return {
      day: format({ weekday: "short", month: "short", day: "numeric", year: "numeric" }),
      month: format({ month: "short" }),
      range: format({ dateStyle: "medium" }),
    };
  }, [locale]);
  const levelOf = useMemo(() => heatLevels(counts.values()), [counts]);

  const end = numberOf(today);
  // Day 0, January 1st of 1970, was a Thursday.
  const monday = end - ((end + 3) % 7);
  const start = monday - (weeks - 1) * 7;
  const first = numberOf(since);
  const countOf = (day: number) => counts.get(dayOf(day)) ?? 0;

  const months = Array.from({ length: weeks }, (_, week) => {
    const at = (offset: number) => new Date((start + (week + offset) * 7) * DAY_MS).getUTCMonth();
    // The leading label yields to a month that starts within two columns, as they would overlap.
    const fits = week > 0 ? at(-1) !== at(0) : at(0) === at(1) && at(0) === at(2);
    return fits ? formats.month.format((start + week * 7) * DAY_MS) : null;
  });

  const picked = value && { lo: numberOf(value.start), hi: numberOf(value.stop) };
  const pointed = hovered ?? focused;
  const single = picked !== null && picked.lo === picked.hi;
  // With one day picked, the next click closes the span: until then it follows the pointer.
  const span =
    single && pointed !== null && pointed >= first
      ? { lo: Math.min(picked.lo, pointed), hi: Math.max(picked.lo, pointed) }
      : picked;

  function pick(day: number) {
    if (day < first) return;
    if (!picked || !single) {
      onChange({ start: dayOf(day), stop: dayOf(day) });
    } else if (day === picked.lo) {
      onChange(null);
    } else {
      onChange({ start: dayOf(Math.min(day, picked.lo)), stop: dayOf(Math.max(day, picked.lo)) });
    }
  }

  const stop = tabStop !== null && tabStop >= start && tabStop <= end ? tabStop : end;

  function onKeyDown(event: KeyboardEvent) {
    if (event.key === "Escape" && (value || (hinted && pointed !== null))) {
      event.preventDefault();
      if (value) onChange(null);
      else setHinted(false);
      return;
    }
    const row = (stop - start) % 7;
    const last = end - ((end - start - row) % 7);
    const next = {
      ArrowLeft: stop - 7,
      ArrowRight: stop + 7,
      ArrowUp: stop - 1,
      ArrowDown: stop + 1,
      Home: start + row,
      End: last,
    }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    if (next < start || next > end) return;
    setTabStop(next);
    gridRef.current?.querySelector<HTMLElement>(`[data-day="${next}"]`)?.focus();
  }

  const total = () => {
    let sum = 0;
    if (span) {
      for (const [day, count] of counts) {
        const at = numberOf(day);
        if (at >= span.lo && at <= span.hi) sum += count;
      }
    }
    return sum;
  };
  const spanning = single && span !== null && span.lo !== span.hi;

  return (
    <div className={cn("flex w-full flex-col gap-3", className)}>
      <div
        ref={gridRef}
        role="grid"
        tabIndex={-1}
        aria-label={label}
        aria-multiselectable
        className="relative grid w-full outline-none"
        style={{
          gridTemplateColumns: `repeat(${weeks}, ${cell}px)`,
          gridTemplateRows: `16px repeat(7, ${cell}px)`,
          gap,
        }}
        onPointerLeave={() => setHovered(null)}
        onKeyDown={onKeyDown}
      >
        {months.map((month, week) =>
          month ? (
            <span
              key={start + week * 7}
              aria-hidden
              className="text-caption-1-regular leading-none whitespace-nowrap text-text-secondary"
              style={{ gridColumn: week + 1, gridRow: 1 }}
            >
              {month}
            </span>
          ) : null,
        )}
        {DAYS.map((weekday) => (
          <div key={weekday} role="row" className="contents">
            {months.map((_, week) => {
              const day = start + week * 7 + weekday;
              if (day > end) return null;
              const known = day >= first;
              const count = countOf(day);
              const step = levelOf(count);
              const lit = (level === null || (known && level === step)) && (!span || (day >= span.lo && day <= span.hi));
              const isEnd = picked !== null && (day === picked.lo || day === picked.hi);
              const away =
                pointed === null
                  ? LIFT.length
                  : Math.max(
                      Math.abs(Math.floor((pointed - start) / 7) - week),
                      Math.abs(((pointed - start) % 7) - weekday),
                    );
              return (
                // The entrance is on this wrapper, so its delay never holds back the dimming and lifting inside.
                <span
                  key={day}
                  role="presentation"
                  className="relative block aspect-square w-full transition-[opacity,scale] duration-300 ease-out motion-reduce:transition-none starting:scale-50 starting:opacity-0"
                  style={{
                    gridColumn: week + 1,
                    gridRow: weekday + 2,
                    transitionDelay: `${(week + weekday) * 8}ms`,
                    zIndex: Math.max(0, LIFT.length - away),
                  }}
                >
                  {/* The hit area takes half the gap on every side, so a pointer never falls between cells. */}
                  <button
                    type="button"
                    role="gridcell"
                    data-day={day}
                    tabIndex={day === stop ? 0 : -1}
                    aria-selected={picked !== null && day >= picked.lo && day <= picked.hi}
                    aria-disabled={!known}
                    aria-label={`${formats.day.format(day * DAY_MS)}: ${known ? labels.count(count) : labels.noRecord}`}
                    className="absolute block rounded-sm transition-opacity duration-200 outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    style={{ inset: -gap / 2, opacity: lit ? 1 : 0.25 }}
                    onPointerEnter={(event) => {
                      if (event.pointerType === "mouse") {
                        setHovered(day);
                        setHinted(true);
                      }
                    }}
                    onFocus={(event) => {
                      setTabStop(day);
                      if (event.currentTarget.matches(":focus-visible")) {
                        setFocused(day);
                        setHinted(true);
                      }
                    }}
                    onBlur={() => setFocused(null)}
                    onClick={() => pick(day)}
                  >
                    <span
                      className={cn(
                        "pointer-events-none absolute block rounded-swatch transition-[scale,box-shadow] duration-200 ease-out motion-reduce:scale-100!",
                        !known && "border border-dashed border-separator-border",
                      )}
                      style={{
                        inset: gap / 2,
                        background: known ? fillOf(step) : undefined,
                        scale: LIFT[away] ?? 1,
                        boxShadow: isEnd
                          ? "0 0 0 2px var(--color-background-primary-default), 0 0 0 3.5px var(--ink)"
                          : "none",
                      }}
                    />
                  </button>
                </span>
              );
            })}
          </div>
        ))}
      </div>
      {pointed === null ? null : (
        <TooltipPrimitive.Root open={hinted} disableHoverablePopup>
          <TooltipPrimitive.Portal>
            <TooltipPrimitive.Positioner
              anchor={() => gridRef.current?.querySelector(`[data-day="${pointed}"]`) ?? null}
              side="top"
              sideOffset={6}
              className="pointer-events-none isolate z-dropdown"
            >
              {/* The cell's own name already says this to a screen reader. */}
              <TooltipPrimitive.Popup
                aria-hidden
                id={id}
                className="flex w-fit flex-col rounded-md bg-ink px-3 py-1.5 text-xs text-background-full tabular-nums"
              >
                <span className="font-medium">
                  {pointed < first ? labels.noRecord : labels.count(spanning ? total() : countOf(pointed))}
                </span>
                <span className="opacity-75">
                  {spanning && span
                    ? formats.range.formatRange(span.lo * DAY_MS, span.hi * DAY_MS)
                    : formats.day.format(pointed * DAY_MS)}
                </span>
              </TooltipPrimitive.Popup>
            </TooltipPrimitive.Positioner>
          </TooltipPrimitive.Portal>
        </TooltipPrimitive.Root>
      )}
      <div
        className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-caption-1-regular text-text-secondary"
        style={{ maxWidth: weeks * (cell + gap) - gap }}
      >
        <span className="tabular-nums">{formats.range.formatRange(start * DAY_MS, end * DAY_MS)}</span>
        <span className="flex items-center" onPointerLeave={() => setLevel(null)}>
          <span className="me-1">{labels.less}</span>
          {STEPS.map((step, index) => (
            <button
              key={step}
              type="button"
              aria-label={labels.level(index)}
              aria-pressed={level === index}
              className="group flex size-6 items-center justify-center rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring"
              onPointerEnter={(event) => {
                if (event.pointerType === "mouse") setLevel(index);
              }}
              onClick={(event) => {
                // A mouse already lit it on the way in.
                if (event.detail === 0 || level !== index) setLevel(level === index ? null : index);
              }}
            >
              <span
                className="size-3 rounded-xs transition-[scale] duration-150 group-aria-pressed:scale-125 motion-reduce:transition-none"
                style={{ background: fillOf(index) }}
              />
            </button>
          ))}
          <span className="ms-1">{labels.more}</span>
        </span>
      </div>
    </div>
  );
}
