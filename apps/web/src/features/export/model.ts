import type { Export, ExportRequest } from "@mtt/contracts";
import { daysInRange, isActive } from "@mtt/domain/export/Export";
import { ExportFormat, ExportStatus } from "@mtt/domain/export/status";
import { shiftDay, utcToday } from "@/lib/time";

export type ExportRange = { start: string; stop: string };

export type CsvRequestDraft = {
  meshId: string;
  /** Null for every device of the mesh. */
  nodeIds: Array<number> | null;
  range: ExportRange;
  /** Devices a past download named. They may have left the mesh since, and stay listed to tick again. */
  named: ReadonlyArray<number>;
};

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

export const EXPORT_PAGE: Record<ExportFormat, "archive" | "csvDownloads"> = {
  [ExportFormat.Csv]: "csvDownloads",
  [ExportFormat.Parquet]: "archive",
};

export function offersOf(row: Pick<Export, "status" | "url">) {
  return {
    progress: row.status === ExportStatus.Running,
    download: row.status === ExportStatus.Ready && !!row.url,
    requestAgain: row.status === ExportStatus.Expired || row.status === ExportStatus.Failed,
    error: row.status === ExportStatus.Failed,
    anotherInterval: !isActive(row.status),
  };
}

export function pollInterval(rows: ReadonlyArray<Pick<Export, "status">> | undefined): number | false {
  return hasActiveExport(rows) ? 3000 : false;
}

/** 0 to 1, for the progress bar of a running export. */
export function progressOf(row: Pick<Export, "days_done" | "days_total">): number {
  return row.days_total ? Math.min(1, row.days_done / row.days_total) : 0;
}

/** The days just before a past download, of the same length. */
function previousInterval(row: Pick<Export, "start" | "stop">): ExportRange {
  const length = daysInRange(row.start, row.stop);
  const stop = shiftDay(row.start, -1);
  return { start: shiftDay(stop, -(length - 1)), stop: stop > utcToday() ? utcToday() : stop };
}

/** A new CSV request starting from a past download's mesh and devices, for the days before it. */
export function anotherIntervalDraft(row: Pick<Export, "mesh_id" | "node_ids" | "start" | "stop">): CsvRequestDraft {
  return {
    meshId: row.mesh_id,
    nodeIds: row.node_ids ?? null,
    named: row.node_ids ?? [],
    range: previousInterval(row),
  };
}
