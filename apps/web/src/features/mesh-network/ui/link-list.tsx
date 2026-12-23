import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { useFormatters } from "@/hooks/use-formatters";
import { snrStrength } from "../model";
import type { LinkPair } from "../model";
import { SelectableRow } from "./selectable-row";

/** Every heard pair, longest first; picking one draws it on the map. */
export function LinkList({
  pairs,
  selected,
  onSelect,
  nodeName,
  snr,
}: {
  pairs: Array<LinkPair>;
  selected: string | null;
  onSelect: (key: string) => void;
  nodeName: (node: number) => string;
  snr: (value: number) => string;
}): ReactElement {
  const { formatMessage, formatNumber } = useIntl();
  const { formatWhen, toRelative } = useFormatters();
  return (
    <ul className="oa-arrive flex flex-col gap-1">
      {pairs.map((pair) => (
        <SelectableRow key={pair.key} active={selected === pair.key} onClick={() => onSelect(pair.key)}>
          <span className="flex items-baseline justify-between gap-3">
            <span className="min-w-0 truncate text-body-2-medium text-text-primary">
              {nodeName(pair.a)} ↔ {nodeName(pair.b)}
            </span>
            <span className="shrink-0 text-body-2-medium text-text-primary tabular-nums">
              {pair.distanceKm == null
                ? "—"
                : formatMessage(
                    { id: "page.meshes.detail.topology.kpi.km", defaultMessage: "{km} km" },
                    { km: formatNumber(pair.distanceKm, { maximumFractionDigits: 1 }) },
                  )}
            </span>
          </span>
          <span className="flex items-center gap-2 text-caption-1-regular text-text-tertiary tabular-nums">
            <span className="h-1 w-10 shrink-0 overflow-hidden rounded-full bg-separator-border" aria-hidden>
              <span
                className="block h-full w-(--fill) rounded-full bg-accent-500"
                style={{ "--fill": `${Math.round(snrStrength(pair.snr) * 100)}%` }}
              />
            </span>
            <span>
              {formatMessage(
                { id: "page.meshes.detail.network.links.snr", defaultMessage: "SNR {snr} dB" },
                { snr: snr(pair.snr) },
              )}
            </span>
            <span aria-hidden>·</span>
            <time dateTime={pair.lastSeen} title={formatWhen(pair.lastSeen)} className="truncate">
              {toRelative(pair.lastSeen) ?? formatWhen(pair.lastSeen)}
            </time>
          </span>
        </SelectableRow>
      ))}
    </ul>
  );
}
