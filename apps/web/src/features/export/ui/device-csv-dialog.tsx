import type { DeviceRead, Export, ExportRequest } from "@mtt/contracts";
import { isActive, rangeProblem } from "@mtt/domain/export/Export";
import { ExportFormat, ExportStatus } from "@mtt/domain/export/status";
import { Button, ButtonLink } from "@mtt/ui/vendor/boardui/base/buttons/button";
import { RiDownloadLine, RiRefreshLine } from "@remixicon/react";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import type { FormEvent, ReactElement } from "react";
import { useIntl } from "react-intl";
import { ErrorCopy } from "@/components/error-copy";
import { Modal } from "@/components/modal";
import { RouterButtonLink } from "@/components/router-button-link";
import { StatusCopy } from "@/components/status-copy";
import { deviceTitle } from "@/features/device/model";
import { pollInterval, progressOf, requestOf } from "@/features/export/model";
import { useExportsQuery } from "@/features/export/queries";
import { exportRepository } from "@/features/export/repository";
import { ExportLimits } from "@/features/export/ui/export-limits";
import { ExportRangeFields } from "@/features/export/ui/export-range-fields";
import type { ExportRange } from "@/features/export/ui/export-range-fields";
import { ExportStatusLabel } from "@/features/export/ui/export-status-label";
import { useRequestExport } from "@/features/export/use-request-export";
import { useFormatters } from "@/hooks/use-formatters";
import { dialogActionsClass, formActionsClass } from "@/lib/dialog-actions";
import { formatBytes, formatDays } from "@/lib/format";
import { lastDays } from "@/lib/time";
import { routes } from "@/router";

export type DeviceCsvDialogProps = {
  device: DeviceRead;
  onClose: () => void;
};

function isThisDevice(row: Export, device: DeviceRead): boolean {
  return row.format === ExportFormat.Csv && row.node_ids?.length === 1 && row.node_ids[0] === device.node_id;
}

/** Ask for one device's readings as CSV over some days, and follow that download until it's ready. */
export function DeviceCsvDialog({ device, onClose }: DeviceCsvDialogProps): ReactElement {
  const { formatMessage, locale } = useIntl();
  const { formatWhen } = useFormatters();
  const [range, setRange] = useState<ExportRange>(() => lastDays(7));
  const exports = useQuery({
    ...exportRepository.meshList(device.mesh_id),
    refetchInterval: (query) => pollInterval(query.state.data),
  });
  const requested = useRequestExport();
  // The API builds one download per owner at a time, of any mesh.
  const busy = useExportsQuery().data?.some((row) => isActive(row.status)) ?? false;
  const latest = exports.data?.find((row) => isThisDevice(row, device));
  const title = deviceTitle(device);

  function submit(body: ExportRequest = { format: ExportFormat.Csv, ...range, node_ids: [device.node_id] }) {
    requested.request(device.mesh_id, body);
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (rangeProblem(range.start, range.stop) === null) {
      submit();
    }
  }

  return (
    <Modal
      open
      title={formatMessage(
        { id: "feature.export.device.title", defaultMessage: "Download {device} as CSV" },
        { device: title },
      )}
      description={formatMessage({
        id: "feature.export.device.description",
        defaultMessage: "This device's readings as one zip, with a CSV file per measurement and day.",
      })}
      onClose={onClose}
    >
      <div className="flex flex-col gap-6">
        <ExportLimits />
        <form className="flex flex-col gap-4" onSubmit={onSubmit}>
          <ExportRangeFields
            idPrefix="device-csv"
            value={range}
            onChange={(next) => {
              requested.reset();
              setRange(next);
            }}
          />
          {requested.error ? (
            <ErrorCopy>{requested.error}</ErrorCopy>
          ) : busy ? (
            <StatusCopy>
              {formatMessage({
                id: "feature.export.error.busy",
                defaultMessage: "You already have a download being prepared. Request this one once it's ready.",
              })}
            </StatusCopy>
          ) : null}
          <div className={formActionsClass}>
            <Button
              type="submit"
              size="xs"
              leadingIcon={RiDownloadLine}
              disabled={busy || requested.pending || rangeProblem(range.start, range.stop) !== null}
            >
              {requested.pending
                ? formatMessage({ id: "feature.export.device.requesting", defaultMessage: "Requesting" })
                : formatMessage({ id: "feature.export.device.request", defaultMessage: "Prepare CSV" })}
            </Button>
          </div>
        </form>

        {latest ? (
          <section className="flex flex-col gap-2" aria-live="polite">
            <h3 className="text-caption-1-medium text-text-secondary">
              {formatMessage({ id: "feature.export.device.latest", defaultMessage: "Latest download of this device" })}
            </h3>
            <div className="oa-squircle-inset flex flex-col gap-3 bg-background-secondary-default px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex min-w-0 flex-col gap-1">
                <div className="flex flex-wrap items-center gap-2">
                  <ExportStatusLabel status={latest.status} />
                  <span className="text-body-regular text-text-primary tabular-nums">
                    {formatDays(latest.start, latest.stop, locale)}
                  </span>
                </div>
                <p className="text-caption-1-regular text-text-secondary">
                  {isActive(latest.status)
                    ? formatMessage(
                        {
                          id: "feature.export.device.progress",
                          defaultMessage:
                            "{done} of {total, plural, one {# day} other {# days}} prepared. You can close this; we'll email you when it's ready.",
                        },
                        { done: latest.days_done, total: latest.days_total },
                      )
                    : latest.status === ExportStatus.Ready
                      ? formatMessage(
                          { id: "feature.export.device.readyUntil", defaultMessage: "{size}, available until {when}." },
                          { size: formatBytes(latest.size ?? 0, locale), when: formatWhen(latest.expires_at) },
                        )
                      : latest.status === ExportStatus.Failed
                        ? (latest.error ?? "")
                        : formatMessage({
                            id: "feature.export.device.expired",
                            defaultMessage: "The file was deleted. Request it again to rebuild it.",
                          })}
                </p>
                {latest.status === ExportStatus.Running ? (
                  <div className="h-1 w-full max-w-xs overflow-hidden rounded-full bg-background-tertiary-default">
                    <div
                      className="h-full w-(--fill) rounded-full bg-accent-500 transition-width"
                      style={{ "--fill": `${progressOf(latest) * 100}%` }}
                    />
                  </div>
                ) : null}
              </div>
              {latest.status === ExportStatus.Ready && latest.url ? (
                <ButtonLink href={latest.url} size="xs" leadingIcon={RiDownloadLine} className="shrink-0">
                  {formatMessage({ id: "feature.export.table.download", defaultMessage: "Download" })}
                </ButtonLink>
              ) : latest.status === ExportStatus.Expired || latest.status === ExportStatus.Failed ? (
                <Button
                  type="button"
                  size="xs"
                  variant="secondary"
                  leadingIcon={RiRefreshLine}
                  className="shrink-0"
                  disabled={requested.pending}
                  onClick={() => submit(requestOf(latest))}
                >
                  {formatMessage({ id: "feature.export.table.requestAgain", defaultMessage: "Request again" })}
                </Button>
              ) : null}
            </div>
          </section>
        ) : null}

        <div className={dialogActionsClass}>
          <RouterButtonLink to={routes.csvDownloads} size="xs" variant="secondary">
            {formatMessage({ id: "feature.export.device.all", defaultMessage: "All CSV downloads" })}
          </RouterButtonLink>
          <Button type="button" size="xs" variant="secondary" onClick={onClose}>
            {formatMessage({ id: "feature.export.device.close", defaultMessage: "Close" })}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
