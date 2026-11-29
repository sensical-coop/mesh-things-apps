import type { Export, ExportRequest } from "@mtt/contracts";

import { isActive } from "@mtt/domain/export/Export";

const DAY_MS = 86_400_000;

/** Today in UTC, as `YYYY-MM-DD`: export days are UTC days. */
export function utcToday(now = new Date()): string {
  return now.toISOString().slice(0, 10);
}

export function shiftDay(day: string, days: number): string {
  return new Date(Date.parse(`${day}T00:00:00Z`) + days * DAY_MS).toISOString().slice(0, 10);
}

/** The last `days` days up to today, the default a form opens with. */
export function lastDays(days: number, now = new Date()): { start: string; stop: string } {
  const stop = utcToday(now);
  return { start: shiftDay(stop, -(days - 1)), stop };
}

/** The request that built an export, to ask for it again or for another range of it. */
export function requestOf(row: Pick<Export, "format" | "start" | "stop" | "node_ids">): ExportRequest {
  const body: ExportRequest = { format: row.format, start: row.start, stop: row.stop };
  if (row.node_ids?.length) body.node_ids = [...row.node_ids];
  return body;
}

/** Poll every few seconds while anything is building; stop once nothing is. */
export function pollInterval(rows: readonly Pick<Export, "status">[] | undefined): number | false {
  return rows?.some((row) => isActive(row.status)) ? 3000 : false;
}

/** 0 to 1, for the progress bar of a running export. */
export function progressOf(row: Pick<Export, "days_done" | "days_total">): number {
  return row.days_total ? Math.min(1, row.days_done / row.days_total) : 0;
}
