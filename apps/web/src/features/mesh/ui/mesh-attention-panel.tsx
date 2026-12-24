import type { DeviceRead } from "@mtt/contracts";
import { cx } from "@mtt/ui/utils";
import { Link } from "@tanstack/react-router";
import { useMemo } from "react";
import type { ReactElement, ReactNode } from "react";
import { useIntl } from "react-intl";
import { PanelFrame } from "@/components/panel-frame";
import { RelativeTime } from "@/components/relative-time";
import { SkeletonRows } from "@/components/skeleton-rows";
import { StatusCopy } from "@/components/status-copy";
import { deviceLastSeen, deviceTitle } from "@/features/device/model";
import { routes } from "@/router";
import { meshAttention } from "../model";

const SHOWN = 3;
const DOT = { critical: "bg-status-rose-text", warning: "bg-status-orange-text", info: "bg-status-blue-text" };

/** A table filter by URL key, e.g. `{ is_gateway: "true", radio: "silent" }`. */
export type DeviceFilter = Record<string, string>;

type Issue = {
  key: string;
  tone: keyof typeof DOT;
  title: string;
  count: number;
  hint: string;
  /** Named in the panel, each with `detail`; the rest are counted. */
  named?: Array<DeviceRead>;
  detail?: (device: DeviceRead) => ReactNode;
  /** Shows them all in the devices table. */
  filter?: DeviceFilter;
};

/** What on the fleet is wrong, worst first, each with what it costs and where to see it. */
export function MeshAttentionPanel({
  title,
  action,
  devices,
  now,
  onShow,
  brief,
}: {
  title: ReactNode;
  /** On the right of the title. */
  action?: ReactNode;
  devices: Array<DeviceRead> | undefined;
  /** When `devices` arrived: a mesh that sends nothing new still goes silent as this moves on. */
  now: number;
  onShow: (filter: DeviceFilter) => void;
  /** Leaves out what each issue means, where several meshes would repeat it. */
  brief?: boolean;
}): ReactElement {
  const { formatMessage } = useIntl();
  const attention = useMemo(() => (devices ? meshAttention(devices, now) : null), [devices, now]);
  const heard = (device: DeviceRead) => <RelativeTime iso={deviceLastSeen(device)} />;
  const listed: Array<Issue> = attention
    ? [
        {
          key: "gatewaysDown",
          tone: "critical" as const,
          title: formatMessage({ id: "page.meshes.detail.attention.gatewaysDown", defaultMessage: "Gateways down" }),
          count: attention.gatewaysDown.length,
          hint: formatMessage({
            id: "page.meshes.detail.attention.gatewaysDownHint",
            defaultMessage: "Not heard for five publish intervals. Whatever only they hear doesn't reach the mesh.",
          }),
          named: attention.gatewaysDown,
          detail: heard,
          filter: { is_gateway: "true", radio: "silent" },
        },
        {
          key: "wentQuiet",
          tone: "warning" as const,
          title: formatMessage({ id: "page.meshes.detail.attention.wentQuiet", defaultMessage: "Went quiet today" }),
          count: attention.wentQuiet.length,
          hint: formatMessage({
            id: "page.meshes.detail.attention.wentQuietHint",
            defaultMessage: "Heard in the last 24 hours, silent since: battery, range or switched off.",
          }),
          named: attention.wentQuiet,
          detail: heard,
        },
        {
          key: "mismatched",
          tone: "warning" as const,
          title: formatMessage({ id: "page.meshes.detail.attention.mismatched", defaultMessage: "Other protocol" }),
          count: attention.mismatched.length,
          hint: formatMessage({
            id: "page.meshes.detail.attention.mismatchedHint",
            defaultMessage:
              "Their firmware speaks another protocol than the mesh, so some of their readings are lost or misread.",
          }),
          filter: { protocol_mismatch: "true" },
        },
        {
          key: "offPreset",
          tone: "warning" as const,
          title: formatMessage({ id: "page.meshes.detail.attention.offPreset", defaultMessage: "Other modem preset" }),
          count: attention.offPreset.length,
          hint: formatMessage(
            {
              id: "page.meshes.detail.attention.offPresetHint",
              defaultMessage:
                "Most of the mesh is on {preset}. On another preset, they and the mesh can't hear each other.",
            },
            { preset: attention.usualPreset },
          ),
          named: attention.offPreset,
          detail: (device) => device.modem_preset,
        },
        {
          key: "blocked",
          tone: "info" as const,
          title: formatMessage({ id: "page.meshes.detail.attention.blocked", defaultMessage: "Blocked" }),
          count: attention.blocked.length,
          hint: formatMessage({
            id: "page.meshes.detail.attention.blockedHint",
            defaultMessage: "Their packets are dropped. Allow the ones that are yours.",
          }),
          filter: { is_allowed: "false" },
        },
      ]
    : [];
  const issues = listed.filter((issue) => issue.count > 0);
  const showButton = (filter: DeviceFilter) => (
    <button
      type="button"
      className="self-start rounded-full py-1 text-caption-1-medium text-accent-600 outline-hidden hover:underline focus-visible:ring-2 focus-visible:ring-border-focus-ring"
      onClick={() => onShow(filter)}
    >
      {formatMessage({ id: "page.meshes.detail.attention.show", defaultMessage: "Show in table" })}
    </button>
  );

  return (
    <PanelFrame title={title} action={action}>
      {!attention ? <SkeletonRows rows={3} /> : null}
      {attention && !issues.length ? (
        <StatusCopy>
          {devices?.length
            ? formatMessage({
                id: "page.meshes.detail.attention.none",
                defaultMessage: "Every gateway is on air and no node went quiet today.",
              })
            : formatMessage({
                id: "page.meshes.detail.devices.none",
                defaultMessage: "No devices registered on this mesh.",
              })}
        </StatusCopy>
      ) : null}
      {issues.length ? (
        <ul className="oa-arrive flex flex-col gap-5 overflow-y-auto pe-1 @4xl/page:max-h-96">
          {issues.map((issue) => (
            <li key={issue.key} className="flex gap-3">
              <span aria-hidden className={cx("mt-1.5 size-2 shrink-0 rounded-full", DOT[issue.tone])} />
              <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                <div className="flex items-baseline justify-between gap-3">
                  <h3 className="text-body-medium text-text-primary">{issue.title}</h3>
                  <span className="text-body-2-medium text-text-primary tabular-nums">{issue.count}</span>
                </div>
                {brief ? null : <p className="text-caption-1-regular text-pretty text-text-tertiary">{issue.hint}</p>}
                {issue.named ? (
                  <ul className="flex flex-col gap-1 text-body-2-regular">
                    {issue.named.slice(0, SHOWN).map((device) => (
                      <li key={device.uuid} className="flex min-w-0 flex-wrap items-baseline justify-between gap-x-3">
                        <Link
                          to={routes.device}
                          params={{ deviceUuid: device.uuid }}
                          className="truncate rounded-full text-text-secondary outline-hidden hover:text-accent-600 focus-visible:ring-2 focus-visible:ring-border-focus-ring"
                        >
                          {deviceTitle(device)}
                        </Link>
                        <span className="shrink-0 text-text-tertiary tabular-nums">{issue.detail?.(device)}</span>
                      </li>
                    ))}
                    {issue.count > SHOWN && !issue.filter ? (
                      <li className="text-text-tertiary">
                        {formatMessage(
                          { id: "page.meshes.detail.attention.more", defaultMessage: "and {count, number} more" },
                          { count: issue.count - SHOWN },
                        )}
                      </li>
                    ) : null}
                  </ul>
                ) : null}
                {issue.filter ? showButton(issue.filter) : null}
              </div>
            </li>
          ))}
        </ul>
      ) : null}
      {attention?.longSilent ? (
        <div className="mt-5 flex flex-col gap-1.5 border-t border-separator-border pt-4">
          <p className="text-caption-1-regular text-pretty text-text-tertiary">
            {formatMessage(
              {
                id: "page.meshes.detail.attention.longSilent",
                defaultMessage:
                  "{count,plural,one{# node hasn't been heard for over a day.} other{# nodes haven't been heard for over a day.}} On a public mesh, most are nodes passing through.",
              },
              { count: attention.longSilent },
            )}
          </p>
          {showButton({ radio: "silent" })}
        </div>
      ) : null}
    </PanelFrame>
  );
}
