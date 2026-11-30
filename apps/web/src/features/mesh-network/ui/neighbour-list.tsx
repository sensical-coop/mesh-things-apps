import type { RfLink } from "@mtt/contracts";
import { RiArrowDownLine, RiArrowUpLine } from "@remixicon/react";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { useFormatters } from "@/hooks/use-formatters";
import type { Neighbour } from "../model";
import { SelectableRow } from "./selectable-row";

/** A device's neighbours with the SNR each way; picking one draws the link on the map. */
export function NeighbourList({
  neighbours,
  selected,
  onSelect,
  nodeName,
}: {
  neighbours: Neighbour[];
  selected: number | null;
  onSelect: (node: number) => void;
  nodeName: (node: number) => string;
}): ReactElement {
  const { formatMessage, formatNumber } = useIntl();
  const { formatWhen, toRelative } = useFormatters();
  const sourceLabel: Record<RfLink["source"], string> = {
    traceroute: formatMessage({ id: "page.devices.detail.links.source.traceroute", defaultMessage: "Traceroute" }),
    neighborinfo: formatMessage({ id: "page.devices.detail.links.source.neighborinfo", defaultMessage: "Neighbor report" }),
    direct: formatMessage({ id: "page.devices.detail.links.source.direct", defaultMessage: "Direct reception" }),
  };
  const hearsLabel = formatMessage({ id: "page.devices.detail.links.hears", defaultMessage: "Heard by this device" });
  const heardByLabel = formatMessage({ id: "page.devices.detail.links.heardBy", defaultMessage: "Heard this device" });
  const snr = (value: number | null) =>
    value == null
      ? "—"
      : formatMessage(
          { id: "page.devices.detail.links.snrValue", defaultMessage: "{snr} dB" },
          { snr: formatNumber(value, { maximumFractionDigits: 1 }) },
        );

  return (
    <ul className="oa-arrive flex flex-col gap-1">
      {neighbours.map((n) => (
        <SelectableRow key={n.node} active={selected === n.node} onClick={() => onSelect(n.node)}>
          <span className="flex items-baseline justify-between gap-3">
            <span className="min-w-0 truncate text-body-2-medium text-text-primary">{nodeName(n.node)}</span>
            {n.distanceKm != null ? (
              <span className="shrink-0 text-body-2-medium text-text-primary tabular-nums">
                {formatMessage(
                  { id: "page.meshes.detail.topology.kpi.km", defaultMessage: "{km} km" },
                  { km: formatNumber(n.distanceKm, { maximumFractionDigits: 1 }) },
                )}
              </span>
            ) : null}
          </span>
          <span className="flex items-center gap-3 text-caption-1-regular text-text-secondary tabular-nums">
            <span className="flex items-center gap-0.5" title={hearsLabel}>
              <RiArrowDownLine className="size-3.5 text-foreground-icon-tertiary" aria-label={hearsLabel} />
              {snr(n.hears)}
            </span>
            <span className="flex items-center gap-0.5" title={heardByLabel}>
              <RiArrowUpLine className="size-3.5 text-foreground-icon-tertiary" aria-label={heardByLabel} />
              {snr(n.heardBy)}
            </span>
            <time dateTime={n.lastSeen} title={formatWhen(n.lastSeen)} className="ms-auto shrink-0 text-text-tertiary">
              {toRelative(n.lastSeen) ?? formatWhen(n.lastSeen)}
            </time>
          </span>
          <span className="truncate text-caption-1-regular text-text-tertiary">
            {n.sources.map((source) => sourceLabel[source]).join(" · ")}
          </span>
        </SelectableRow>
      ))}
    </ul>
  );
}
