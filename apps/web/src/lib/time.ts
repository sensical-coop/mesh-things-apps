import { DAY_MS, HOUR_MS } from "@mtt/domain/shared/duration";

/** What a chart's time axis spans, in epoch ms. */
export type TimeRange = readonly [start: number, end: number];

const WINDOW_PATTERN = /^(\d+)(s|m|h|d)$/;
const UNIT_MS = { s: 1000, m: 60_000, h: HOUR_MS, d: DAY_MS } as const;

/** The API's window or bucket size (`30s`, `15m`, `6h`, `1d`) in milliseconds, or null when it doesn't parse. */
export function parseWindowMs(window: string): number | null {
  const match = WINDOW_PATTERN.exec(window);
  if (!match) {
    return null;
  }
  return Number(match[1]) * UNIT_MS[match[2] as keyof typeof UNIT_MS];
}

/** Today in UTC, as `YYYY-MM-DD`: export days are UTC days. */
export function utcToday(now = new Date()): string {
  return now.toISOString().slice(0, 10);
}

export function shiftDay(day: string, days: number): string {
  return new Date(Date.parse(`${day}T00:00:00Z`) + days * UNIT_MS.d).toISOString().slice(0, 10);
}

export function lastDays(days: number, now = new Date()): { start: string; stop: string } {
  const stop = utcToday(now);
  return { start: shiftDay(stop, -(days - 1)), stop };
}
