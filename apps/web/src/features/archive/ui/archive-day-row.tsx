import { API_URL } from "@mtt/contracts/runtime";
import { cn } from "@mtt/ui/utils";
import { Button, ButtonLink } from "@mtt/ui/vendor/boardui/base/buttons/button";
import { RiArrowDownSLine, RiArrowRightSLine, RiFolderZipLine } from "@remixicon/react";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { partitionDownloadUrl, partitionLabel } from "@/features/archive/model";
import type { ArchiveDay } from "@/features/archive/model";
import { useFormatters } from "@/hooks/use-formatters";
import { formatBytes } from "@/lib/format";

export type ArchiveDayRowProps = {
  meshId: string;
  day: ArchiveDay;
  expanded: boolean;
  onToggle: () => void;
  /** Request this day as a Parquet export. */
  onExport: () => void;
  exporting: boolean;
};

const cellClass = "h-10 px-3.5 py-0 align-middle first:ps-4 last:pe-4";

/** One UTC day of files, exportable as one zip; expanded, one link per stored hour. */
export function ArchiveDayRow({
  meshId,
  day,
  expanded,
  onToggle,
  onExport,
  exporting,
}: ArchiveDayRowProps): ReactElement {
  const { formatMessage, locale } = useIntl();
  const { formatWhen } = useFormatters();
  const hoursId = `archive-hours-${day.dt}`;
  const dayLabel = new Date(`${day.dt}T00:00:00Z`).toLocaleDateString(locale, {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });

  return (
    <>
      <tr className="text-text-primary hover:bg-background-primary-hover">
        <td className={cellClass}>
          <button
            type="button"
            className="inline-flex items-center gap-1.5 rounded-full text-start outline-hidden hover:underline hover:underline-offset-2 focus-visible:ring-2 focus-visible:ring-border-focus-ring"
            aria-expanded={expanded}
            aria-controls={hoursId}
            onClick={onToggle}
          >
            {expanded ? (
              <RiArrowDownSLine className="size-4 shrink-0" aria-hidden />
            ) : (
              <RiArrowRightSLine className="size-4 shrink-0" aria-hidden />
            )}
            <span className="tabular-nums">{dayLabel}</span>
          </button>
        </td>
        <td
          className={cn(cellClass, "text-text-secondary tabular-nums")}
          data-label={formatMessage({ id: "feature.archive.files.columns.hours", defaultMessage: "Hours" })}
        >
          {formatMessage(
            { id: "feature.archive.files.hourCount", defaultMessage: "{count, plural, one {# hour} other {# hours}}" },
            { count: day.hours.length },
          )}
        </td>
        <td
          className={cn(cellClass, "text-end text-text-secondary tabular-nums")}
          data-label={formatMessage({ id: "feature.archive.files.columns.size", defaultMessage: "Size" })}
        >
          {formatBytes(day.bytes, locale)}
        </td>
        <td
          className={cn(cellClass, "text-text-secondary tabular-nums")}
          data-label={formatMessage({ id: "feature.archive.files.columns.updated", defaultMessage: "Last written" })}
        >
          {formatWhen(day.lastModified)}
        </td>
        <td className={cn(cellClass, "text-right")}>
          <Button
            type="button"
            size="xs"
            variant="secondary"
            leadingIcon={RiFolderZipLine}
            disabled={exporting}
            aria-label={formatMessage(
              { id: "feature.archive.files.exportDayLabel", defaultMessage: "Export every hour of {day} as a zip" },
              { day: dayLabel },
            )}
            onClick={onExport}
          >
            {formatMessage({ id: "feature.archive.files.exportDay", defaultMessage: "Export" })}
          </Button>
        </td>
      </tr>
      {expanded ? (
        <tr id={hoursId}>
          <td colSpan={5} className="px-4 pb-3">
            <ul className="oa-arrive flex flex-wrap gap-1.5" aria-label={dayLabel}>
              {day.hours.map((hour) => (
                <li key={hour.hour}>
                  <ButtonLink
                    href={partitionDownloadUrl(API_URL, meshId, hour)}
                    size="xs"
                    variant="secondary"
                    className="tabular-nums"
                    title={formatBytes(hour.size, locale)}
                    aria-label={formatMessage(
                      { id: "feature.archive.files.downloadLabel", defaultMessage: "Download {hour}" },
                      { hour: partitionLabel(hour) },
                    )}
                  >
                    {`${String(hour.hour).padStart(2, "0")}:00`}
                  </ButtonLink>
                </li>
              ))}
            </ul>
          </td>
        </tr>
      ) : null}
    </>
  );
}
