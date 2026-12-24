import type { RfLink } from "@mtt/contracts";
import { RiArrowDownLine, RiArrowRightUpLine, RiArrowUpLine } from "@remixicon/react";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { RouterButtonLink } from "@/components/router-button-link";
import { useFormatters } from "@/hooks/use-formatters";
import { routes } from "@/router/router";
import type { Neighbour } from "../model";
import { SelectableRow } from "./selectable-row";

/**
 * A device's neighbours: name and age, then the SNR each way under them; picking one draws the link on the map.
 * A column no neighbour fills (a client that hears nobody, links all from direct receptions) is left out.
 */
export function NeighbourList({
  neighbours,
  selected,
  onSelect,
  nodeName,
  deviceUuid,
}: {
  neighbours: Array<Neighbour>;
  selected: number | null;
  onSelect: (node: number) => void;
  nodeName: (node: number) => string;
  /** The registration of a neighbour on this mesh, to link to its page. */
  deviceUuid: (node: number) => string | undefined;
}): ReactElement {
  const { formatMessage, formatNumber } = useIntl();
  const { formatWhen, toRelative } = useFormatters();
  const sourceLabel: Record<RfLink["source"], string> = {
    traceroute: formatMessage({ id: "page.devices.detail.links.source.traceroute", defaultMessage: "Traceroute" }),
    neighborinfo: formatMessage({
      id: "page.devices.detail.links.source.neighborinfo",
      defaultMessage: "Neighbor report",
    }),
    direct: formatMessage({ id: "page.devices.detail.links.source.direct", defaultMessage: "Direct reception" }),
  };
  const hearsLabel = formatMessage({ id: "page.devices.detail.links.hears", defaultMessage: "Heard by this device" });
  const heardByLabel = formatMessage({ id: "page.devices.detail.links.heardBy", defaultMessage: "Heard this device" });
  const dash = formatMessage({ id: "common.format.emDash", defaultMessage: "—" });
  const snr = (value: number | null) =>
    value == null
      ? dash
      : formatMessage(
          { id: "page.devices.detail.links.snrValue", defaultMessage: "{snr} dB" },
          { snr: formatNumber(value, { maximumFractionDigits: 1 }) },
        );
  const showHears = neighbours.some((n) => n.hears != null);
  const showHeardBy = neighbours.some((n) => n.heardBy != null);
  const showDistance = neighbours.some((n) => n.distanceKm != null);
  const showSources = new Set(neighbours.map((n) => n.sources.join())).size > 1;

  return (
    <ul className="oa-arrive flex flex-col gap-1">
      {neighbours.map((n) => (
        <SelectableRow
          key={n.node}
          active={selected === n.node}
          onClick={() => onSelect(n.node)}
          action={
            deviceUuid(n.node) ? (
              <RouterButtonLink
                to={routes.device}
                params={{ deviceUuid: deviceUuid(n.node)! }}
                search={{ tab: "network" }}
                size="xs"
                variant="secondary"
                iconOnly
                leadingIcon={RiArrowRightUpLine}
                aria-label={formatMessage(
                  { id: "page.devices.detail.links.open", defaultMessage: "Open {name}" },
                  { name: nodeName(n.node) },
                )}
              />
            ) : null
          }
        >
          <span className="flex items-baseline justify-between gap-3">
            <span className="min-w-0 truncate text-body-2-medium text-text-primary">{nodeName(n.node)}</span>
            <time
              dateTime={n.lastSeen}
              title={formatWhen(n.lastSeen)}
              className="shrink-0 text-caption-1-regular text-text-tertiary"
            >
              {toRelative(n.lastSeen) ?? formatWhen(n.lastSeen)}
            </time>
          </span>
          <span className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-caption-1-regular text-text-secondary tabular-nums">
            {showHears ? (
              <span className="flex w-16 shrink-0 items-center gap-0.5" title={hearsLabel}>
                <RiArrowDownLine className="size-3.5 text-foreground-icon-tertiary" aria-label={hearsLabel} />
                {snr(n.hears)}
              </span>
            ) : null}
            {showHeardBy ? (
              <span className="flex w-16 shrink-0 items-center gap-0.5" title={heardByLabel}>
                <RiArrowUpLine className="size-3.5 text-foreground-icon-tertiary" aria-label={heardByLabel} />
                {snr(n.heardBy)}
              </span>
            ) : null}
            {showDistance ? (
              <span className="w-14 shrink-0">
                {n.distanceKm == null
                  ? dash
                  : formatMessage(
                      { id: "page.meshes.detail.topology.kpi.km", defaultMessage: "{km} km" },
                      { km: formatNumber(n.distanceKm, { maximumFractionDigits: 1 }) },
                    )}
              </span>
            ) : null}
            {showSources ? (
              <span className="text-text-tertiary">{n.sources.map((source) => sourceLabel[source]).join(" · ")}</span>
            ) : null}
          </span>
        </SelectableRow>
      ))}
    </ul>
  );
}
