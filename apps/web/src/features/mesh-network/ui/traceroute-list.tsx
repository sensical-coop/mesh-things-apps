import type { Traceroute } from "@mtt/contracts";
import { cx } from "@mtt/ui/utils/cx";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { useFormatters } from "@/hooks/use-formatters";
import { snrGrade, weakestHop } from "../model";
import { RouteStrip } from "./route-strip";
import { SelectableRow } from "./selectable-row";

const NAMED_RELAYS = 2;
const GRADE_TONE = { good: "text-text-tertiary", fair: "text-status-orange-text", weak: "text-status-rose-text" };

export function TracerouteList({
  traceroutes,
  selected,
  onSelect,
  nodeName,
  snr,
}: {
  traceroutes: Array<Traceroute>;
  selected: number | null;
  onSelect: (id: number) => void;
  nodeName: (node: number) => string;
  snr: (value: number) => string;
}): ReactElement {
  const { formatMessage, formatNumber, formatList } = useIntl();
  const { formatWhen, toRelative } = useFormatters();
  return (
    <ul className="oa-arrive flex flex-col gap-1">
      {traceroutes.map((t) => {
        const relays = t.towards.slice(1, t.complete ? -1 : undefined).filter((node) => node !== t.target);
        const active = selected === t.id;
        const weakest = weakestHop(t);
        const shown = relays.slice(0, NAMED_RELAYS).map(nodeName);
        const rest = relays.length - shown.length;
        const via = relays.length
          ? formatMessage(
              { id: "page.meshes.detail.network.traceroutes.via", defaultMessage: "via {relays}" },
              {
                relays: formatList(
                  rest
                    ? [
                        ...shown,
                        formatMessage(
                          { id: "page.meshes.detail.network.traceroutes.moreRelays", defaultMessage: "{count} more" },
                          { count: rest },
                        ),
                      ]
                    : shown,
                  { type: "conjunction" },
                ),
              },
            )
          : null;
        const route = t.complete
          ? [
              formatMessage(
                {
                  id: "page.meshes.detail.network.traceroutes.hops",
                  defaultMessage: "{count, plural, =0 {Direct} one {# hop} other {# hops}}",
                },
                { count: relays.length },
              ),
              via,
            ]
          : [
              formatMessage({ id: "page.meshes.detail.network.traceroutes.noReply", defaultMessage: "No reply heard" }),
              relays.length
                ? formatMessage(
                    {
                      id: "page.meshes.detail.network.traceroutes.lastHeard",
                      defaultMessage: "last relayed by {node}",
                    },
                    { node: nodeName(relays.at(-1)!) },
                  )
                : null,
            ];
        return (
          <SelectableRow key={t.id} active={active} onClick={() => onSelect(t.id)}>
            <span className="flex items-baseline justify-between gap-3">
              <span className="min-w-0 truncate text-body-2-medium text-text-primary">
                {nodeName(t.origin)} → {nodeName(t.target)}
              </span>
              <time
                dateTime={t.heard_at}
                title={formatWhen(t.heard_at)}
                className="shrink-0 text-caption-1-regular text-text-tertiary tabular-nums"
              >
                {toRelative(t.heard_at) ?? formatWhen(t.heard_at)}
              </time>
            </span>
            <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <RouteStrip
                towards={t.towards}
                snrs={t.snr_towards}
                complete={t.complete}
                active={active}
                nodeName={nodeName}
              />
              <span className="text-caption-1-regular text-text-secondary">
                {[
                  ...route,
                  t.distance_km != null
                    ? formatMessage(
                        { id: "page.meshes.detail.network.traceroutes.distance", defaultMessage: "{km} km" },
                        { km: formatNumber(t.distance_km, { maximumFractionDigits: 1 }) },
                      )
                    : null,
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </span>
            </span>
            {weakest ? (
              <span
                className="text-caption-1-regular text-text-tertiary"
                title={t.snr_towards.map((value) => (value == null ? "–" : snr(value))).join(" / ")}
              >
                {formatMessage(
                  {
                    id: "page.meshes.detail.network.traceroutes.weakest",
                    defaultMessage: "Weakest hop {from} → {to}: <tone>{snr} dB, {quality}</tone>",
                  },
                  {
                    from: nodeName(weakest.from),
                    to: nodeName(weakest.to),
                    snr: snr(weakest.snr),
                    quality: formatMessage(
                      {
                        id: "page.meshes.detail.network.traceroutes.grade",
                        defaultMessage: "{grade, select, good {good} fair {fair} other {weak}}",
                      },
                      { grade: snrGrade(weakest.snr) },
                    ),
                    tone: (chunks) => (
                      <span className={cx("text-caption-1-medium", GRADE_TONE[snrGrade(weakest.snr)])}>{chunks}</span>
                    ),
                  },
                )}
              </span>
            ) : null}
          </SelectableRow>
        );
      })}
    </ul>
  );
}
