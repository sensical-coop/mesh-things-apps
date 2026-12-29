import type { Export } from "@mtt/contracts";
import { isActive } from "@mtt/domain/export/Export";
import { ExportStatus } from "@mtt/domain/export/status";
import { cx } from "@mtt/ui/utils";
import { Button, ButtonLink } from "@mtt/ui/vendor/boardui/base/buttons/button";
import {
  RiCalendarLine,
  RiCalendarScheduleLine,
  RiDownloadLine,
  RiHardDrive3Line,
  RiHistoryLine,
  RiNodeTree,
  RiPulseLine,
  RiRefreshLine,
  RiRouterLine,
  RiTimeLine,
} from "@remixicon/react";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { RelativeTime } from "@/components/relative-time";
import { TableCard } from "@/components/table-card";
import { hasActiveExport, offersOf } from "@/features/export/model";
import { useExportsQuery } from "@/features/export/queries";
import { ExportProgress } from "@/features/export/ui/export-progress";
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
  onAnotherInterval: (row: Export) => void;
  /** While a request is on its way, so the buttons can't send it twice. */
  requesting: boolean;
};

const headClass =
  "h-10 bg-background-secondary-default px-2.5 text-start align-middle text-body-2-medium whitespace-nowrap text-text-secondary first:ps-4 last:pe-4 shadow-table-head last:shadow-table-head-end";
const cellClass = "p-2.5 align-middle first:ps-4 last:pe-4";

/** The actions stay in reach when the columns need more room than there is. */
const pinnedClass =
  "@xl/table:sticky @xl/table:inset-e-0 @xl/table:z-2 @xl/table:before:absolute @xl/table:before:inset-y-0 @xl/table:before:start-0 @xl/table:before:w-px @xl/table:before:bg-separator-border";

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
  const anyActive = hasActiveExport(useExportsQuery().data);

  function devicesLabel(row: Export): string {
    if (!row.node_ids?.length) {
      return formatMessage({ id: "feature.export.table.allDevices", defaultMessage: "All devices" });
    }
    return row.node_ids.map((node) => deviceTitles?.get(`${row.mesh_id}:${node}`) ?? `Node ${node}`).join(", ");
  }

  const columns = {
    devices: formatMessage({ id: "feature.export.table.devices", defaultMessage: "Devices" }),
    days: formatMessage({ id: "feature.export.table.days", defaultMessage: "Days (UTC)" }),
    requested: formatMessage({ id: "feature.export.table.requested", defaultMessage: "Requested" }),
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
                <span className="inline-flex w-max items-center gap-1.5">
                  <RiNodeTree aria-hidden className="size-3.5 shrink-0" />
                  {formatMessage({ id: "feature.export.table.mesh", defaultMessage: "Mesh" })}
                </span>
              </th>
            ) : null}
            <th className={headClass}>
              <span className="inline-flex w-max items-center gap-1.5">
                <RiRouterLine aria-hidden className="size-3.5 shrink-0" />
                {columns.devices}
              </span>
            </th>
            <th className={headClass}>
              <span className="inline-flex w-max items-center gap-1.5">
                <RiCalendarLine aria-hidden className="size-3.5 shrink-0" />
                {columns.days}
              </span>
            </th>
            <th className={headClass}>
              <span className="inline-flex w-max items-center gap-1.5">
                <RiHistoryLine aria-hidden className="size-3.5 shrink-0" />
                {columns.requested}
              </span>
            </th>
            <th className={headClass}>
              <span className="inline-flex w-max items-center gap-1.5">
                <RiPulseLine aria-hidden className="size-3.5 shrink-0" />
                {columns.status}
              </span>
            </th>
            <th className={cx(headClass, "text-end")}>
              <span className="inline-flex w-max items-center gap-1.5">
                <RiHardDrive3Line aria-hidden className="size-3.5 shrink-0" />
                {columns.size}
              </span>
            </th>
            <th className={headClass}>
              <span className="inline-flex w-max items-center gap-1.5">
                <RiTimeLine aria-hidden className="size-3.5 shrink-0" />
                {columns.available}
              </span>
            </th>
            <th className={cx(headClass, pinnedClass, "text-end")}>
              <span className="sr-only">
                {formatMessage({ id: "feature.export.table.actions", defaultMessage: "Actions" })}
              </span>
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => {
            const offers = offersOf(row);
            return (
              <tr key={row.id} className="border-t border-separator-border text-text-primary">
                {meshTitles ? (
                  <td className={cx(cellClass, "min-w-32")}>{meshTitles.get(row.mesh_id) ?? dash}</td>
                ) : null}
                <td
                  className={cx(cellClass, "max-w-[16rem] truncate")}
                  title={devicesLabel(row)}
                  data-label={columns.devices}
                >
                  {devicesLabel(row)}
                </td>
                <td className={cx(cellClass, "whitespace-nowrap tabular-nums")} data-label={columns.days}>
                  {formatDays(row.start, row.stop, locale)}
                </td>
                <td className={cx(cellClass, "text-text-secondary")} data-label={columns.requested}>
                  <RelativeTime iso={row.created_at} />
                </td>
                <td className={cellClass} data-label={columns.status}>
                  <div className="flex min-w-28 flex-col items-start gap-1">
                    <ExportStatusLabel status={row.status} />
                    {offers.progress ? <ExportProgress row={row} /> : null}
                    {offers.error && row.error ? (
                      <span className="text-caption-1-regular text-text-secondary">{row.error}</span>
                    ) : null}
                  </div>
                </td>
                <td
                  className={cx(cellClass, "text-end whitespace-nowrap text-text-secondary tabular-nums")}
                  data-label={columns.size}
                >
                  {row.size != null ? formatBytes(row.size, locale) : dash}
                </td>
                <td
                  className={cx(cellClass, "whitespace-nowrap text-text-secondary tabular-nums")}
                  data-label={columns.available}
                >
                  {row.status === ExportStatus.Ready ? formatWhen(row.expires_at) : dash}
                </td>
                {/* Labelled, though with nothing: on a phone two buttons leave the title no room, so they go below. */}
                <td
                  className={cx(cellClass, pinnedClass, "bg-background-primary-default text-end")}
                  data-label=""
                  data-card={isActive(row.status) ? "off" : undefined}
                >
                  <div className="flex flex-wrap justify-end gap-1.5 @xl/table:ms-auto @xl/table:w-max">
                    {offers.download && row.url ? (
                      <ButtonLink href={row.url} size="xs" leadingIcon={RiDownloadLine}>
                        {formatMessage({ id: "feature.export.table.download", defaultMessage: "Download" })}
                      </ButtonLink>
                    ) : null}
                    {offers.requestAgain ? (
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
                    {offers.anotherInterval ? (
                      <Button
                        type="button"
                        size="xs"
                        variant="secondary"
                        className="shrink-0"
                        leadingIcon={RiCalendarScheduleLine}
                        aria-label={formatMessage({
                          id: "feature.export.table.anotherInterval",
                          defaultMessage: "Request other days for the same devices",
                        })}
                        onClick={() => onAnotherInterval(row)}
                      >
                        {formatMessage({ id: "feature.export.table.otherDays", defaultMessage: "Other days" })}
                      </Button>
                    ) : null}
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </TableCard>
  );
}
