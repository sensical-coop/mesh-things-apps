import type { Export } from "@mtt/contracts";
import { isActive } from "@mtt/domain/export/Export";
import { ExportStatus } from "@mtt/domain/export/status";
import { cn } from "@mtt/ui/utils";
import { Button, ButtonLink } from "@mtt/ui/vendor/boardui/base/buttons/button";
import {
  RiCalendarLine,
  RiCalendarScheduleLine,
  RiDownloadLine,
  RiHardDrive3Line,
  RiNodeTree,
  RiPulseLine,
  RiRefreshLine,
  RiRouterLine,
  RiTimeLine,
} from "@remixicon/react";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { TableCard } from "@/components/table-card";
import { progressOf } from "@/features/export/model";
import { ExportStatusLabel } from "@/features/export/ui/export-status-label";
import { useFormatters } from "@/hooks/use-formatters";
import { formatBytes, formatDays } from "@/lib/format";

export type ExportsTableProps = {
  rows: ReadonlyArray<Export>;
  /** Mesh titles by id; the column is left out without them, as on a page about one mesh. */
  meshTitles?: ReadonlyMap<string, string>;
  /** Device titles by `<mesh_id>:<node_id>`. */
  deviceTitles?: ReadonlyMap<string, string>;
  onRequestAgain: (row: Export) => void;
  onAnotherInterval?: (row: Export) => void;
  /** While a request is on its way, so the buttons can't send it twice. */
  requesting: boolean;
};

const headClass =
  "h-10 bg-background-secondary-default px-3.5 text-start align-middle text-body-2-medium whitespace-nowrap text-text-secondary first:ps-4 last:pe-4 shadow-table-head last:shadow-table-head-end";
const cellClass = "px-3.5 py-2.5 align-middle first:ps-4 last:pe-4";

/** Downloads, newest first: what each holds, how it's going, and what can be done with it. */
export function ExportsTable({
  rows,
  meshTitles,
  deviceTitles,
  onRequestAgain,
  onAnotherInterval,
  requesting,
}: ExportsTableProps): ReactElement {
  const { formatMessage, locale } = useIntl();
  const { formatWhen } = useFormatters();
  const dash = formatMessage({ id: "common.format.emDash", defaultMessage: "—" });
  const anyActive = rows.some((row) => isActive(row.status));

  function devicesLabel(row: Export): string {
    if (!row.node_ids?.length) {
      return formatMessage({ id: "feature.export.table.allDevices", defaultMessage: "All devices" });
    }
    return row.node_ids.map((node) => deviceTitles?.get(`${row.mesh_id}:${node}`) ?? `Node ${node}`).join(", ");
  }

  const columns = {
    devices: formatMessage({ id: "feature.export.table.devices", defaultMessage: "Devices" }),
    days: formatMessage({ id: "feature.export.table.days", defaultMessage: "Days (UTC)" }),
    status: formatMessage({ id: "feature.export.table.status", defaultMessage: "Status" }),
    size: formatMessage({ id: "feature.export.table.size", defaultMessage: "Size" }),
    available: formatMessage({ id: "feature.export.table.available", defaultMessage: "Available until" }),
  };

  return (
    <TableCard>
      <table className="oa-cards w-full min-w-176 text-left text-body-2-regular tabular-nums">
        <thead>
          <tr>
            {meshTitles ? (
              <th className={headClass}>
                <span className="inline-flex items-center gap-1.5">
                  <RiNodeTree aria-hidden className="size-3.5 shrink-0" />
                  {formatMessage({ id: "feature.export.table.mesh", defaultMessage: "Mesh" })}
                </span>
              </th>
            ) : null}
            <th className={headClass}>
              <span className="inline-flex items-center gap-1.5">
                <RiRouterLine aria-hidden className="size-3.5 shrink-0" />
                {columns.devices}
              </span>
            </th>
            <th className={headClass}>
              <span className="inline-flex items-center gap-1.5">
                <RiCalendarLine aria-hidden className="size-3.5 shrink-0" />
                {columns.days}
              </span>
            </th>
            <th className={headClass}>
              <span className="inline-flex items-center gap-1.5">
                <RiPulseLine aria-hidden className="size-3.5 shrink-0" />
                {columns.status}
              </span>
            </th>
            <th className={cn(headClass, "text-end")}>
              <span className="inline-flex items-center gap-1.5">
                <RiHardDrive3Line aria-hidden className="size-3.5 shrink-0" />
                {columns.size}
              </span>
            </th>
            <th className={headClass}>
              <span className="inline-flex items-center gap-1.5">
                <RiTimeLine aria-hidden className="size-3.5 shrink-0" />
                {columns.available}
              </span>
            </th>
            <th className={cn(headClass, "text-end")}>
              <span className="sr-only">
                {formatMessage({ id: "feature.export.table.actions", defaultMessage: "Actions" })}
              </span>
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id} className="border-t border-separator-border text-text-primary">
              {meshTitles ? <td className={cellClass}>{meshTitles.get(row.mesh_id) ?? dash}</td> : null}
              <td
                className={cn(cellClass, "max-w-[16rem] truncate")}
                title={devicesLabel(row)}
                data-label={columns.devices}
              >
                {devicesLabel(row)}
              </td>
              <td className={cn(cellClass, "whitespace-nowrap tabular-nums")} data-label={columns.days}>
                {formatDays(row.start, row.stop, locale)}
              </td>
              <td className={cellClass} data-label={columns.status}>
                <div className="flex min-w-36 flex-col items-start gap-1">
                  <ExportStatusLabel status={row.status} />
                  {row.status === ExportStatus.Running ? (
                    <div
                      className="h-1 w-full overflow-hidden rounded-full bg-background-tertiary-default"
                      role="progressbar"
                      aria-valuemin={0}
                      aria-valuemax={row.days_total}
                      aria-valuenow={row.days_done}
                      aria-label={formatMessage(
                        {
                          id: "feature.export.table.progress",
                          defaultMessage: "{done} of {total, plural, one {# day} other {# days}}",
                        },
                        { done: row.days_done, total: row.days_total },
                      )}
                    >
                      <div
                        className="h-full w-(--fill) rounded-full bg-accent-500 transition-width"
                        style={{ "--fill": `${progressOf(row) * 100}%` }}
                      />
                    </div>
                  ) : null}
                  {row.status === ExportStatus.Failed && row.error ? (
                    <span className="text-caption-1-regular text-text-secondary">{row.error}</span>
                  ) : null}
                </div>
              </td>
              <td
                className={cn(cellClass, "text-end whitespace-nowrap text-text-secondary tabular-nums")}
                data-label={columns.size}
              >
                {row.size != null ? formatBytes(row.size, locale) : dash}
              </td>
              <td
                className={cn(cellClass, "whitespace-nowrap text-text-secondary tabular-nums")}
                data-label={columns.available}
              >
                {row.status === ExportStatus.Ready ? formatWhen(row.expires_at) : dash}
              </td>
              <td className={cn(cellClass, "text-right")}>
                <div className="flex justify-end gap-1.5">
                  {row.status === ExportStatus.Ready && row.url ? (
                    <ButtonLink href={row.url} size="xs" leadingIcon={RiDownloadLine}>
                      {formatMessage({ id: "feature.export.table.download", defaultMessage: "Download" })}
                    </ButtonLink>
                  ) : null}
                  {row.status === ExportStatus.Expired || row.status === ExportStatus.Failed ? (
                    <Button
                      type="button"
                      size="xs"
                      variant="secondary"
                      className="shrink-0"
                      leadingIcon={RiRefreshLine}
                      disabled={requesting || anyActive}
                      title={
                        anyActive
                          ? formatMessage({
                              id: "feature.export.table.waitHint",
                              defaultMessage: "Available once the download being prepared is ready.",
                            })
                          : undefined
                      }
                      onClick={() => onRequestAgain(row)}
                    >
                      {formatMessage({ id: "feature.export.table.requestAgain", defaultMessage: "Request again" })}
                    </Button>
                  ) : null}
                  {onAnotherInterval && !isActive(row.status) ? (
                    <Button
                      type="button"
                      size="xs"
                      variant="secondary"
                      iconOnly
                      leadingIcon={RiCalendarScheduleLine}
                      aria-label={formatMessage({
                        id: "feature.export.table.anotherInterval",
                        defaultMessage: "Request other days for the same devices",
                      })}
                      title={formatMessage({
                        id: "feature.export.table.anotherInterval",
                        defaultMessage: "Request other days for the same devices",
                      })}
                      onClick={() => onAnotherInterval(row)}
                    />
                  ) : null}
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </TableCard>
  );
}
