import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { RelativeTime } from "@/components/relative-time";
import type { LinkPair } from "../model";
import { useRadioFormat } from "../use-radio-format";
import { SelectableRow } from "./selectable-row";
import { SnrMeter } from "./snr-level";

export function LinkList({
  pairs,
  selected,
  onSelect,
  nodeName,
  limit,
}: {
  pairs: Array<LinkPair>;
  selected: string | null;
  onSelect: (key: string) => void;
  nodeName: (node: number) => string;
  limit: number;
}): ReactElement {
  const { formatMessage } = useIntl();
  const radio = useRadioFormat();
  return (
    <ul className="oa-arrive flex flex-col gap-1">
      {pairs.map((pair) => (
        <SelectableRow key={pair.key} active={selected === pair.key} onClick={() => onSelect(pair.key)}>
          <span className="flex items-baseline justify-between gap-3">
            <span className="min-w-0 truncate text-body-2-medium text-text-primary">
              {nodeName(pair.a)} ↔ {nodeName(pair.b)}
            </span>
            <span className="shrink-0 text-body-2-medium text-text-primary tabular-nums">
              {pair.distanceKm == null ? "—" : radio.km(pair.distanceKm)}
            </span>
          </span>
          <span className="flex items-center gap-2 text-caption-1-regular text-text-tertiary tabular-nums">
            <SnrMeter snr={pair.snr} limit={limit} className="h-1 w-10 shrink-0" />
            <span>
              {formatMessage(
                { id: "page.meshes.detail.network.links.snr", defaultMessage: "SNR {snr} dB" },
                { snr: radio.decimal(pair.snr) },
              )}
            </span>
            <span aria-hidden>·</span>
            <RelativeTime iso={pair.lastSeen} className="truncate" />
          </span>
        </SelectableRow>
      ))}
    </ul>
  );
}
