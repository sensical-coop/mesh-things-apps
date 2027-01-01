import { cx } from "@mtt/ui/utils";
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
import { hasTime, ISSUE_KINDS, issueTarget, SEVERITY_LOOK } from "../issue-look";
import { isMeshIssue, isUrgent } from "../model";
import type { MeshIssue } from "../model";
import { useAttention } from "../use-attention";

const NAMED_DEVICES = 2;

export function AttentionBell(): ReactElement {
  const { formatMessage, formatList } = useIntl();
  const [open, setOpen] = useState(false);
  const { issues, pending, meshes, devices, sources, deletions, exports } = useAttention(open);
  const urgent = issues.filter(isUrgent).length;
  const failed = [meshes, devices, sources, deletions, exports].some((query) => query.isError);
  const title = formatMessage({ id: "feature.attention.bell.title", defaultMessage: "Notices" });
  const names = (devices: MeshIssue["devices"]) =>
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
                  "{count, plural, =0 {{failed, select, true {Notices. Something went wrong} other {Notices}}} one {{failed, select, true {Notices: {count, number} needs attention. Something went wrong} other {Notices: {count, number} needs attention}}} other {{failed, select, true {Notices: {count, number} need attention. Something went wrong} other {Notices: {count, number} need attention}}}}",
              },
              { count: urgent, failed: String(failed) },
            )}
            className="relative flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-full text-foreground-icon-secondary outline-hidden hover:bg-background-primary-hover focus-visible:ring-2 focus-visible:ring-border-focus-ring focus-visible:ring-inset data-popup-open:bg-background-primary-hover"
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
              {formatMessage({ id: "page.overview.error", defaultMessage: "We couldn't load your meshes." })}
            </LoadError>
            <LoadError query={devices}>
              {formatMessage({
                id: "feature.attention.devicesError",
                defaultMessage: "We couldn't load your devices. Try again.",
              })}
            </LoadError>
            <LoadError query={sources}>
              {formatMessage({ id: "page.sources.list.panel.error", defaultMessage: "We couldn't load the sources." })}
            </LoadError>
            <LoadError query={deletions}>
              {formatMessage({
                id: "page.dataDeletions.panel.error",
                defaultMessage: "We couldn't load the deletions.",
              })}
            </LoadError>
            <LoadError query={exports}>
              {formatMessage({
                id: "page.csvDownloads.list.error",
                defaultMessage: "We couldn't load your downloads.",
              })}
            </LoadError>
          </div>
        ) : null}
        {issues.length ? (
          <ul>
            {issues.map((issue) => {
              const { icon: Icon } = ISSUE_KINDS[issue.kind];
              const { text } = SEVERITY_LOOK[issue.severity];
              return (
                <li key={issue.id}>
                  <Link
                    {...issueTarget(issue)}
                    onClick={() => setOpen(false)}
                    className="flex gap-2.5 rounded-lg p-2 outline-hidden hover:bg-background-primary-hover focus-visible:ring-2 focus-visible:ring-border-focus-ring focus-visible:ring-inset"
                  >
                    <span className={cx("flex h-5 items-center", text)}>
                      <Icon className="size-4 shrink-0" aria-hidden />
                    </span>
                    <span className="flex min-w-0 flex-1 flex-col">
                      <span className="flex items-baseline justify-between gap-3">
                        <span className={cx("text-body-medium", text)}>
                          {formatMessage(ISSUE_KINDS[issue.kind].label)}
                        </span>
                        {hasTime(issue) ? (
                          <span className="shrink-0 text-caption-1-regular text-text-secondary">
                            <RelativeTime iso={issue.at} />
                          </span>
                        ) : null}
                      </span>
                      <span className="text-body-2-regular wrap-anywhere text-text-secondary">
                        {/* With none live it is all of them. */}
                        {isMeshIssue(issue) && issue.kind !== "noneLive" && issue.devices.length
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
            {formatMessage({ id: "feature.attention.bell.none", defaultMessage: "Everything OK." })}
          </p>
        )}
      </PopoverContent>
    </Popover>
  );
}
