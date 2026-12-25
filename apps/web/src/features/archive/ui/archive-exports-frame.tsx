import type { ArchiveManifest } from "@mtt/contracts";
import { EXPORT_MAX_DAYS, rangeProblem } from "@mtt/domain/export/Export";
import { ExportFormat } from "@mtt/domain/export/status";
import { Button } from "@mtt/ui/vendor/boardui/base/buttons/button";
import { Frame, FrameDescription, FrameHeader, FramePanel, FrameTitle } from "@mtt/ui/vendor/reui/frame";
import { RiFolderZipLine } from "@remixicon/react";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import type { FormEvent, ReactElement, ReactNode } from "react";
import { useIntl } from "react-intl";
import { LoadError } from "@/components/load-error";
import { SkeletonRows } from "@/components/skeleton-rows";
import { StatusCopy } from "@/components/status-copy";
import { pollInterval, requestOf } from "@/features/export/model";
import { exportRepository } from "@/features/export/repository";
import { ExportHistoryHeading } from "@/features/export/ui/export-history-heading";
import { ExportRangeFields } from "@/features/export/ui/export-range-fields";
import type { ExportRange } from "@/features/export/ui/export-range-fields";
import { ExportsTable } from "@/features/export/ui/exports-table";
import type { RequestExportState } from "@/features/export/use-request-export";
import { shiftDay } from "@/lib/time";

export type ArchiveExportsFrameProps = {
  meshId: string;
  manifest: ArchiveManifest | undefined;
  requested: RequestExportState;
  /** The mesh picker, which heads the frame like the CSV form's. */
  picker: ReactNode;
};

/** The whole archive, or its last EXPORT_MAX_DAYS days when it holds more. */
function wholeArchive(manifest: ArchiveManifest | undefined): ExportRange {
  const first = manifest?.partitions[0]?.dt ?? "";
  const last = manifest?.partitions.at(-1)?.dt ?? "";
  if (!first || !last) {
    return { start: first, stop: last };
  }
  const earliest = shiftDay(last, -(EXPORT_MAX_DAYS - 1));
  return { start: first < earliest ? earliest : first, stop: last };
}

/**
 * A range of the archive as one zip of its hourly files, prepared in the background,
 * and the mesh's Parquet exports so far.
 */
export function ArchiveExportsFrame({ meshId, manifest, requested, picker }: ArchiveExportsFrameProps): ReactElement {
  const { formatMessage } = useIntl();
  const [range, setRange] = useState<ExportRange>(() => wholeArchive(manifest));
  const exports = useQuery({
    ...exportRepository.meshList(meshId),
    refetchInterval: (query) => pollInterval(query.state.data),
  });
  const rows = (exports.data ?? []).filter((row) => row.format === ExportFormat.Parquet);
  const empty = manifest != null && manifest.partitions.length === 0;

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (rangeProblem(range.start, range.stop) === null) {
      requested.request(meshId, { format: ExportFormat.Parquet, ...range });
    }
  }

  return (
    <Frame className="shadow-card" id="archive-exports">
      <FrameHeader>
        <FrameTitle>
          {formatMessage({ id: "feature.archive.exports.title", defaultMessage: "New download" })}
        </FrameTitle>
        <FrameDescription>
          {formatMessage({
            id: "feature.archive.exports.description",
            defaultMessage: "Each export has a folder per day, with one Parquet file per hour.",
          })}
        </FrameDescription>
      </FrameHeader>
      <FramePanel className="flex flex-col gap-6">
        {picker}
        {!manifest ? null : empty ? (
          <StatusCopy>
            {formatMessage({
              id: "feature.archive.exports.nothing",
              defaultMessage: "Nothing to export yet. Files appear once a stored device reports.",
            })}
          </StatusCopy>
        ) : (
          <form className="flex flex-col gap-4" onSubmit={onSubmit}>
            <ExportRangeFields
              idPrefix="archive-export"
              value={range}
              onChange={(next) => {
                requested.reset();
                setRange(next);
              }}
            />
            {requested.error ? <StatusCopy>{requested.error}</StatusCopy> : null}
            <div className="flex justify-end">
              <Button
                type="submit"
                size="small"
                leadingIcon={RiFolderZipLine}
                disabled={requested.pending || rangeProblem(range.start, range.stop) !== null}
              >
                {requested.pending
                  ? formatMessage({ id: "feature.export.device.requesting", defaultMessage: "Requesting" })
                  : formatMessage({ id: "feature.archive.exports.request", defaultMessage: "Export as ZIP" })}
              </Button>
            </div>
          </form>
        )}
        <ExportHistoryHeading
          description={formatMessage({
            id: "feature.archive.exports.history",
            defaultMessage: "Expired downloads can be requested again. Use the calendar icon for other date ranges.",
          })}
        />
        {exports.isPending ? <SkeletonRows rows={2} /> : null}
        <LoadError query={exports}>
          {formatMessage({ id: "page.csvDownloads.list.error", defaultMessage: "Your downloads didn't load." })}
        </LoadError>
        {exports.data && rows.length === 0 ? (
          <StatusCopy>
            {formatMessage({ id: "feature.export.history.empty", defaultMessage: "No downloads yet." })}
          </StatusCopy>
        ) : null}
        {rows.length ? (
          <ExportsTable
            rows={rows}
            requesting={requested.pending}
            onRequestAgain={(row) => requested.request(meshId, requestOf(row))}
            onAnotherInterval={(row) => {
              requested.reset();
              setRange({ start: row.start, stop: row.stop });
              document.getElementById("archive-export-start")?.focus();
            }}
          />
        ) : null}
      </FramePanel>
    </Frame>
  );
}
