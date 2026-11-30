import type { Traceroute } from "@mtt/contracts";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { useFormatters } from "@/hooks/use-formatters";
import { RouteStrip } from "./route-strip";
import { SelectableRow } from "./selectable-row";

export function TracerouteList({
  traceroutes,
  selected,
  onSelect,
  nodeName,
  snr,
}: {
  traceroutes: Traceroute[];
  selected: number | null;
  onSelect: (id: number) => void;
  nodeName: (node: number) => string;
  snr: (value: number) => string;
}): ReactElement {
  const { formatMessage, formatNumber } = useIntl();
  const { formatWhen, toRelative } = useFormatters();
  return (
    <ul className="oa-arrive flex flex-col gap-1">
      {traceroutes.map((t) => {
        const hops = Math.max(0, t.towards.length - 2);
        const measured = t.snr_towards.filter((v): v is number => v != null);
        const active = selected === t.id;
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
              <span className="text-caption-1-regular text-text-tertiary tabular-nums">
                {[
                  t.complete
                    ? formatMessage(
                        {
                          id: "page.meshes.detail.network.traceroutes.hops",
                          defaultMessage: "{count, plural, =0 {Direct} one {# hop} other {# hops}}",
                        },
                        { count: hops },
                      )
                    : formatMessage({
                        id: "page.meshes.detail.network.traceroutes.partial",
                        defaultMessage: "Heard on its way out",
                      }),
                  t.distance_km != null
                    ? formatMessage(
                        { id: "page.meshes.detail.network.traceroutes.distance", defaultMessage: "{km} km" },
                        { km: formatNumber(t.distance_km, { maximumFractionDigits: 1 }) },
                      )
                    : null,
                  measured.length
                    ? formatMessage(
                        { id: "page.meshes.detail.network.traceroutes.snrs", defaultMessage: "SNR {values} dB" },
                        { values: measured.map(snr).join(" / ") },
                      )
                    : null,
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </span>
            </span>
          </SelectableRow>
        );
      })}
    </ul>
  );
}
