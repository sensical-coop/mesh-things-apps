import { ExportFormat } from "@mtt/domain/export/status";
import { cx } from "@mtt/ui/utils/cx";
import { Popover, PopoverContent, PopoverTitle, PopoverTrigger } from "@mtt/ui/vendor/shadcn/popover";
import { RiNotification3Line } from "@remixicon/react";
import { Link } from "@tanstack/react-router";
import { useState } from "react";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { LoadError } from "@/components/load-error";
import { RelativeTime } from "@/components/relative-time";
import { SkeletonBlock } from "@/components/skeleton-block";
import { deviceTitle } from "@/features/device/model";
import { MESH_PROBLEMS } from "@/features/mesh/model";
import { routes } from "@/router";
import { hasTime, ISSUE_ICONS, ISSUE_TEXT, useIssueLabels } from "../issue-look";
import { isMeshIssue, isUrgent } from "../model";
import type { Issue } from "../model";
import { useAttention } from "../use-attention";

const NAMED_DEVICES = 2;

/** Where the issue is dealt with; a mesh's opens on its devices, filtered as the URL keys of that tab say. */
function target(issue: Issue) {
  const { kind, format, meshId, devices } = issue;
  if (isMeshIssue(issue)) {
    const filter =
      kind === "noneLive"
        ? { tab: "devices", radio: "silent" }
        : (MESH_PROBLEMS as ReadonlyArray<string>).includes(kind)
          ? { tab: "devices", problem: `has_any_of:${kind}` }
          : {};
    return {
      to: routes.mesh,
      params: { meshId: meshId! },
      search: filter,
      hash: devices.length ? "mesh-devices" : undefined,
    };
  }
  if (kind === "exportFailed") {
    return format === ExportFormat.Parquet
      ? { to: routes.archive, search: { mesh: meshId } }
      : { to: routes.csvDownloads };
  }
  return { to: kind === "deletionSoon" || kind === "deletionOverdue" ? routes.dataDeletions : routes.sources };
}

/** Everything that wants the caller's attention, behind a bell that counts it. */
export function AttentionBell(): ReactElement {
  const { formatMessage, formatList } = useIntl();
  const labels = useIssueLabels();
  const [open, setOpen] = useState(false);
  const { issues, pending, meshes, devices, sources, deletions, exports } = useAttention(open);
  const urgent = issues.filter(isUrgent).length;
  const failed = [meshes, devices, sources, deletions, exports].some((query) => query.isError);
  const title = formatMessage({ id: "feature.attention.bell.title", defaultMessage: "Notices" });
  const names = (devices: Issue["devices"]) =>
    formatList([
      ...devices.slice(0, NAMED_DEVICES).map(deviceTitle),
      ...(devices.length > NAMED_DEVICES
        ? [
            formatMessage(
              { id: "page.overview.moreDevices", defaultMessage: "{count, number} more" },
              { count: devices.length - NAMED_DEVICES },
            ),
          ]
        : []),
    ]);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        render={
          <button
            type="button"
            aria-label={formatMessage(
              {
                id: "feature.attention.bell.label",
                defaultMessage:
                  "Notices{count, plural, =0 {} one {: # needs attention} other {: # need attention}}{failed, select, true {. Not everything could be checked} other {}}",
              },
              { count: urgent, failed: String(failed) },
            )}
            className="relative -me-2 flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-full text-foreground-icon-secondary outline-hidden hover:bg-background-primary-hover focus-visible:ring-2 focus-visible:ring-border-focus-ring focus-visible:ring-inset data-popup-open:bg-background-primary-hover"
          />
        }
      >
        <RiNotification3Line aria-hidden className="size-5" />
        {urgent || failed ? (
          <span
            aria-hidden
            className="absolute inset-e-0.5 top-0.5 flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-primary px-1 text-caption-1-medium text-primary-foreground tabular-nums"
          >
            {urgent || "!"}
          </span>
        ) : null}
      </PopoverTrigger>
      <PopoverContent
        className="oa-squircle max-h-[min(32rem,var(--available-height))] w-96 max-w-[calc(100vw-2rem)] gap-0 overflow-y-auto border border-separator-border bg-background-primary-default p-2 text-text-primary shadow-dropdown"
        align="end"
      >
        <PopoverTitle className="px-2 py-1.5 text-body-medium text-text-primary">{title}</PopoverTitle>
        {failed ? (
          <div className="flex flex-col gap-2 px-2 pb-2">
            <LoadError query={meshes}>
              {formatMessage({ id: "page.overview.error", defaultMessage: "Your meshes didn't load." })}
            </LoadError>
            <LoadError query={devices}>
              {formatMessage({ id: "feature.attention.devicesError", defaultMessage: "Your devices didn't load." })}
            </LoadError>
            <LoadError query={sources}>
              {formatMessage({ id: "page.sources.list.panel.error", defaultMessage: "Sources didn't load." })}
            </LoadError>
            <LoadError query={deletions}>
              {formatMessage({ id: "page.dataDeletions.panel.error", defaultMessage: "Deletions didn't load." })}
            </LoadError>
            <LoadError query={exports}>
              {formatMessage({ id: "page.csvDownloads.list.error", defaultMessage: "Your downloads didn't load." })}
            </LoadError>
          </div>
        ) : null}
        {issues.length ? (
          <ul>
            {issues.map((issue) => {
              const Icon = ISSUE_ICONS[issue.kind];
              return (
                <li key={issue.id}>
                  <Link
                    {...target(issue)}
                    onClick={() => setOpen(false)}
                    className="flex gap-2.5 rounded-lg p-2 outline-hidden hover:bg-background-primary-hover focus-visible:ring-2 focus-visible:ring-border-focus-ring focus-visible:ring-inset"
                  >
                    <span className={cx("flex h-5 items-center", ISSUE_TEXT[issue.severity])}>
                      <Icon className="size-4 shrink-0" aria-hidden />
                    </span>
                    <span className="flex min-w-0 flex-1 flex-col">
                      <span className="flex items-baseline justify-between gap-3">
                        <span className={cx("text-body-medium", ISSUE_TEXT[issue.severity])}>{labels[issue.kind]}</span>
                        {hasTime(issue) ? (
                          <span className="shrink-0 text-caption-1-regular text-text-secondary">
                            <RelativeTime iso={issue.at} />
                          </span>
                        ) : null}
                      </span>
                      <span className="text-body-2-regular wrap-anywhere text-text-secondary">
                        {/* With none live it is all of them. */}
                        {issue.devices.length && issue.kind !== "noneLive"
                          ? `${issue.where} · ${names(issue.devices)}`
                          : issue.where}
                      </span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        ) : pending ? (
          <SkeletonBlock className="mx-2 mb-2 h-10" />
        ) : failed ? null : (
          <p className="px-2 pb-2 text-body-regular text-text-secondary">
            {formatMessage({ id: "feature.attention.bell.none", defaultMessage: "Nothing needs your attention." })}
          </p>
        )}
      </PopoverContent>
    </Popover>
  );
}
