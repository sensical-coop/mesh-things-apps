import type { Traceroute } from "@mtt/contracts";
import { cx } from "@mtt/ui/utils";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { RelativeTime } from "@/components/relative-time";
import { snrGrade, tracerouteRelays, weakestHop } from "../model";
import { SNR_TONE } from "../snr-tone";
import { useRadioFormat } from "../use-radio-format";
import { RouteStrip } from "./route-strip";
import { SelectableRow } from "./selectable-row";

const NAMED_RELAYS = 2;
const GRADE_TONE = { ...SNR_TONE, good: "text-text-tertiary" };

export function TracerouteList({
  traceroutes,
  selected,
  onSelect,
  nodeName,
  snrLimit,
}: {
  traceroutes: Array<Traceroute>;
  selected: number | null;
  onSelect: (id: number) => void;
  nodeName: (node: number) => string;
  snrLimit: number;
}): ReactElement {
  const { formatMessage, formatList } = useIntl();
  const radio = useRadioFormat();
  return (
    <ul className="oa-arrive flex flex-col gap-1">
      {traceroutes.map((t) => {
        const relays = tracerouteRelays(t);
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
          ? [radio.hops(relays.length), via]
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
              <RelativeTime iso={t.heard_at} className="shrink-0 text-caption-1-regular text-text-tertiary" />
            </span>
            <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <RouteStrip
                towards={t.towards}
                snrs={t.snr_towards}
                complete={t.complete}
                active={active}
                nodeName={nodeName}
                limit={snrLimit}
              />
              <span className="text-caption-1-regular text-text-secondary">
                {[...route, t.distance_km != null ? radio.km(t.distance_km) : null].filter(Boolean).join(" · ")}
              </span>
            </span>
            {weakest ? (
              <span
                className="text-caption-1-regular text-text-tertiary"
                title={t.snr_towards.map((value) => (value == null ? "–" : radio.decimal(value))).join(" / ")}
              >
                {formatMessage(
                  {
                    id: "page.meshes.detail.network.traceroutes.weakest",
                    defaultMessage: "Weakest hop {from} → {to}: <tone>{snr} dB, {quality}</tone>",
                  },
                  {
                    from: nodeName(weakest.from),
                    to: nodeName(weakest.to),
                    snr: radio.decimal(weakest.snr),
                    quality: formatMessage(
                      {
                        id: "page.meshes.detail.network.traceroutes.grade",
                        defaultMessage: "{grade, select, good {good} fair {fair} other {weak}}",
                      },
                      { grade: snrGrade(weakest.snr, snrLimit) },
                    ),
                    tone: (chunks) => (
                      <span className={cx("text-caption-1-medium", GRADE_TONE[snrGrade(weakest.snr, snrLimit)])}>
                        {chunks}
                      </span>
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
