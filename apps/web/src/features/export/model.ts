import type { Export, ExportRequest } from "@mtt/contracts";
import { isActive } from "@mtt/domain/export/Export";

/** The request that built an export, to ask for it again or for another range of it. */
export function requestOf(row: Pick<Export, "format" | "start" | "stop" | "node_ids">): ExportRequest {
  const body: ExportRequest = { format: row.format, start: row.start, stop: row.stop };
  if (row.node_ids?.length) {
    body.node_ids = [...row.node_ids];
  }
  return body;
}

/** The API builds one download per owner at a time, so while any is building another can't be asked for. */
export function hasActiveExport(rows: ReadonlyArray<Pick<Export, "status">> | undefined): boolean {
  return rows?.some((row) => isActive(row.status)) ?? false;
}

export function pollInterval(rows: ReadonlyArray<Pick<Export, "status">> | undefined): number | false {
  return hasActiveExport(rows) ? 3000 : false;
}

/** 0 to 1, for the progress bar of a running export. */
export function progressOf(row: Pick<Export, "days_done" | "days_total">): number {
  return row.days_total ? Math.min(1, row.days_done / row.days_total) : 0;
}
