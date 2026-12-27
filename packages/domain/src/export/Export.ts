import { DAY_MS } from "../shared/duration.ts";
import { RangeProblem, ExportStatus } from "./status.ts";

/** Mirrors READINGS__EXPORT_MAX_DAYS on a default instance. */
export const EXPORT_MAX_DAYS = 366;
/** How long a ready export's file is kept, and how long exports stay listed. */
export const EXPORT_FILE_HOURS = 24;
export const EXPORT_HISTORY_DAYS = 30;

/** Days from `start` to `stop`, both included. */
export function daysInRange(start: string, stop: string): number {
  return Math.round((Date.parse(`${stop}T00:00:00Z`) - Date.parse(`${start}T00:00:00Z`)) / DAY_MS) + 1;
}

/** What is wrong with a range before asking the API, or null. */
export function rangeProblem(start: string, stop: string): RangeProblem | null {
  if (!start || !stop) {
    return RangeProblem.Missing;
  }
  if (stop < start) {
    return RangeProblem.Reversed;
  }
  if (daysInRange(start, stop) > EXPORT_MAX_DAYS) {
    return RangeProblem.TooLong;
  }
  return null;
}

/** Queued or running: still being built. */
export function isActive(status: ExportStatus): boolean {
  return status === ExportStatus.Queued || status === ExportStatus.Running;
}
