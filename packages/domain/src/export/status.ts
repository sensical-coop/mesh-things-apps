export const ExportStatus = {
  Queued: "queued",
  Running: "running",
  Ready: "ready",
  Failed: "failed",
  Expired: "expired",
} as const;

export type ExportStatus = (typeof ExportStatus)[keyof typeof ExportStatus];

export const ExportFormat = {
  Csv: "csv",
  Parquet: "parquet",
} as const;

export type ExportFormat = (typeof ExportFormat)[keyof typeof ExportFormat];

export const RangeProblem = {
  Missing: "missing",
  Reversed: "reversed",
  TooLong: "tooLong",
} as const;

export type RangeProblem = (typeof RangeProblem)[keyof typeof RangeProblem];
