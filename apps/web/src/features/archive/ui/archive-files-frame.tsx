import type { ArchiveManifest } from "@mtt/contracts";
import { ExportFormat } from "@mtt/domain/export/status";
import { cn } from "@mtt/ui/utils";
import { Button } from "@mtt/ui/vendor/boardui/base/buttons/button";
import { Frame, FrameDescription, FrameHeader, FramePanel, FrameTitle } from "@mtt/ui/vendor/reui/frame";
import {
  RiArchiveStackLine,
  RiCalendarLine,
  RiDownloadLine,
  RiEditLine,
  RiHardDrive3Line,
  RiTimeLine,
} from "@remixicon/react";
import { useMemo, useState } from "react";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { Kpi } from "@/components/kpi/kpi";
import { KpiSkeleton } from "@/components/kpi/kpi-skeleton";
import { StatusCopy } from "@/components/status-copy";
import { TableCard } from "@/components/table-card";
import { groupByDay, summarizeArchive } from "@/features/archive/model";
import { ArchiveDayRow } from "@/features/archive/ui/archive-day-row";
import type { RequestExportState } from "@/features/export/use-request-export";
import { formatBytes } from "@/lib/format";

export type ArchiveFilesFrameProps = {
  meshId: string;
  manifest: ArchiveManifest | undefined;
  pending: boolean;
  failed: boolean;
  requested: RequestExportState;
};

/** Two weeks at first; the rest on request. */
const DAYS_SHOWN = 14;

const headClass =
  "h-10 bg-background-secondary-default px-3.5 text-start align-middle text-body-2-medium whitespace-nowrap text-text-secondary first:ps-4 last:pe-4 shadow-table-head last:shadow-table-head-end";

/** What's stored for the mesh, a row per UTC day, newest first; each opens into its hours. */
export function ArchiveFilesFrame({
  meshId,
  manifest,
  pending,
  failed,
  requested,
}: ArchiveFilesFrameProps): ReactElement {
  const { formatMessage, locale } = useIntl();
  const partitions = useMemo(() => manifest?.partitions ?? [], [manifest]);
  const summary = summarizeArchive(partitions);
  const days = useMemo(() => groupByDay(partitions), [partitions]);
  const [expanded, setExpanded] = useState<ReadonlySet<string>>(new Set());
  const [showAll, setShowAll] = useState(false);
  const shown = showAll ? days : days.slice(0, DAYS_SHOWN);
  const dash = formatMessage({ id: "common.format.emDash", defaultMessage: "—" });

  function toggle(dt: string) {
    setExpanded((current) => {
      const next = new Set(current);
      if (!next.delete(dt)) {
        next.add(dt);
      }
      return next;
    });
  }

  return (
    <Frame className="shadow-card">
      <FrameHeader className="flex flex-row items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-1">
          <FrameTitle>{formatMessage({ id: "feature.archive.files.title", defaultMessage: "Files" })}</FrameTitle>
          <FrameDescription>
            {manifest
              ? formatMessage(
                  {
                    id: "feature.archive.files.description",
                    defaultMessage: "Stored under {prefix}.",
                  },
                  { prefix: manifest.prefix },
                )
              : formatMessage({
                  id: "feature.archive.files.descriptionLoading",
                  defaultMessage: "One Parquet file per hour of readings.",
                })}
          </FrameDescription>
        </div>
      </FrameHeader>
      <FramePanel className="flex flex-col gap-6">
        {pending ? <KpiSkeleton className="@md:grid-cols-2 @min-[49rem]:grid-cols-4" tileClassName="px-4" /> : null}
        {failed ? (
          <StatusCopy>
            {formatMessage({
              id: "feature.archive.files.error",
              defaultMessage: "The file list didn't load. The archive storage may be unreachable; try again shortly.",
            })}
          </StatusCopy>
        ) : null}
        {manifest ? (
          <>
            <div
              className="oa-arrive grid gap-3 @md:grid-cols-2 @min-[49rem]:grid-cols-4"
              role="group"
              aria-label={formatMessage({
                id: "feature.archive.files.summaryLabel",
                defaultMessage: "Archive summary",
              })}
            >
              <Kpi
                icon={RiArchiveStackLine}
                label={formatMessage({ id: "feature.archive.files.kpi.files", defaultMessage: "Files" })}
                value={summary.files.toLocaleString(locale)}
                hint={formatMessage(
                  {
                    id: "feature.archive.files.kpi.days",
                    defaultMessage: "{count, plural, one {# day} other {# days}}",
                  },
                  { count: days.length },
                )}
              />
              <Kpi
                icon={RiHardDrive3Line}
                label={formatMessage({ id: "feature.archive.files.kpi.size", defaultMessage: "Size" })}
                value={formatBytes(summary.bytes, locale)}
              />
              <Kpi
                icon={RiCalendarLine}
                label={formatMessage({ id: "feature.archive.files.kpi.first", defaultMessage: "First hour (UTC)" })}
                value={summary.first ?? dash}
              />
              <Kpi
                icon={RiCalendarLine}
                label={formatMessage({ id: "feature.archive.files.kpi.last", defaultMessage: "Latest hour (UTC)" })}
                value={summary.last ?? dash}
              />
            </div>
            {days.length ? (
              <div className="flex flex-col gap-3">
                <TableCard>
                  <table className="oa-cards w-full min-w-160 text-left text-body-2-regular tabular-nums">
                    <thead>
                      <tr>
                        <th className={headClass}>
                          <span className="inline-flex items-center gap-1.5">
                            <RiCalendarLine aria-hidden className="size-3.5 shrink-0" />
                            {formatMessage({ id: "feature.archive.files.columns.day", defaultMessage: "Day (UTC)" })}
                          </span>
                        </th>
                        <th className={headClass}>
                          <span className="inline-flex items-center gap-1.5">
                            <RiTimeLine aria-hidden className="size-3.5 shrink-0" />
                            {formatMessage({ id: "feature.archive.files.columns.hours", defaultMessage: "Hours" })}
                          </span>
                        </th>
                        <th className={cn(headClass, "text-end")}>
                          <span className="inline-flex items-center gap-1.5">
                            <RiHardDrive3Line aria-hidden className="size-3.5 shrink-0" />
                            {formatMessage({ id: "feature.archive.files.columns.size", defaultMessage: "Size" })}
                          </span>
                        </th>
                        <th className={headClass}>
                          <span className="inline-flex items-center gap-1.5">
                            <RiEditLine aria-hidden className="size-3.5 shrink-0" />
                            {formatMessage({
                              id: "feature.archive.files.columns.updated",
                              defaultMessage: "Last written",
                            })}
                          </span>
                        </th>
                        <th className={cn(headClass, "text-end")}>
                          <span className="inline-flex w-full items-center justify-end gap-1.5">
                            <RiDownloadLine aria-hidden className="size-3.5 shrink-0" />
                            {formatMessage({ id: "feature.archive.files.columns.export", defaultMessage: "Export" })}
                          </span>
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {shown.map((day) => (
                        <ArchiveDayRow
                          key={day.dt}
                          meshId={meshId}
                          day={day}
                          expanded={expanded.has(day.dt)}
                          onToggle={() => toggle(day.dt)}
                          exporting={requested.pending}
                          onExport={() => {
                            requested.request(meshId, { format: ExportFormat.Parquet, start: day.dt, stop: day.dt });
                            document
                              .getElementById("archive-exports")
                              ?.scrollIntoView({ behavior: "smooth", block: "start" });
                          }}
                        />
                      ))}
                    </tbody>
                  </table>
                </TableCard>
                {days.length > DAYS_SHOWN ? (
                  <Button
                    type="button"
                    size="xs"
                    variant="secondary"
                    className="self-start"
                    onClick={() => setShowAll((all) => !all)}
                  >
                    {showAll
                      ? formatMessage(
                          { id: "feature.archive.files.showRecent", defaultMessage: "Show the last {count} days" },
                          { count: DAYS_SHOWN },
                        )
                      : formatMessage(
                          { id: "feature.archive.files.showAll", defaultMessage: "Show all {count, number} days" },
                          { count: days.length },
                        )}
                  </Button>
                ) : null}
              </div>
            ) : (
              <StatusCopy>
                {formatMessage({
                  id: "feature.archive.files.empty",
                  defaultMessage: "Nothing archived yet. Files appear once a stored device reports.",
                })}
              </StatusCopy>
            )}
          </>
        ) : null}
      </FramePanel>
    </Frame>
  );
}
