import type { RfLink } from "@mtt/contracts";
import { cx } from "@mtt/ui/utils";
import { RiArrowRightUpLine } from "@remixicon/react";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { IconTooltip } from "@/components/icon-tooltip";
import { RelativeTime } from "@/components/relative-time";
import { RouterButtonLink } from "@/components/router-button-link";
import type { DeviceTab } from "@/features/device/model";
import { routes } from "@/router";
import type { Neighbour } from "../model";
import { useRadioFormat } from "../use-radio-format";
import { SelectableRow } from "./selectable-row";
import { SnrLevel } from "./snr-level";

/**
 * A device's neighbours, with one column of signal per direction: the two ways of a link are separate measurements.
 * Picking one draws the link on the map. A direction no neighbour fills (links all from direct receptions) is left out.
 */
export function NeighbourList({
  neighbours,
  limit,
  selected,
  onSelect,
  nodeName,
  deviceUuid,
}: {
  neighbours: Array<Neighbour>;
  /** The lowest SNR this mesh decodes, which the signals are graded against. */
  limit: number;
  selected: number | null;
  onSelect: (node: number) => void;
  nodeName: (node: number) => string;
  /** The registration of a neighbour on this mesh, to link to its page. */
  deviceUuid: (node: number) => string | undefined;
}): ReactElement {
  const { formatMessage } = useIntl();
  const radio = useRadioFormat();
  const sourceLabel: Record<RfLink["source"], string> = {
    traceroute: formatMessage({ id: "page.devices.detail.links.source.traceroute", defaultMessage: "Traceroute" }),
    neighborinfo: formatMessage({
      id: "page.devices.detail.links.source.neighborinfo",
      defaultMessage: "Neighbor report",
    }),
    direct: formatMessage({ id: "page.devices.detail.links.source.direct", defaultMessage: "Direct reception" }),
  };
  const directions = [
    {
      way: "heardBy" as const,
      label: formatMessage({ id: "page.devices.detail.links.heardBy", defaultMessage: "Hears this device" }),
    },
    {
      way: "hears" as const,
      label: formatMessage({ id: "page.devices.detail.links.hears", defaultMessage: "This device hears it" }),
    },
  ].filter(({ way }) => neighbours.some((n) => n[way] != null));
  const showSources = new Set(neighbours.map((n) => n.sources.join())).size > 1;
  const both = directions.length > 1;
  // The signal sits beside the name; with two of them, only where both fit.
  const columns = cx(
    "grid gap-x-4 gap-y-2",
    both ? "grid-cols-2 @lg:grid-cols-[minmax(0,1fr)_7.5rem_7.5rem]" : "grid-cols-[minmax(0,1fr)_6rem]",
  );

  const openLabel = (node: number) =>
    formatMessage({ id: "page.devices.detail.links.open", defaultMessage: "Open {name}" }, { name: nodeName(node) });

  return (
    <div className="@container flex flex-col gap-1">
      {/* Tells two directions apart; each value repeats its own for a screen reader. pe-9 is the room of the row's link. */}
      {both ? (
        <div className="pe-9" aria-hidden>
          <div className={cx(columns, "pe-3 text-caption-1-medium text-text-tertiary")}>
            <span className="hidden @lg:block" />
            {directions.map(({ way, label }) => (
              <span key={way}>{label}</span>
            ))}
          </div>
        </div>
      ) : null}
      <ul
        className={cx(
          "oa-arrive grid gap-x-8",
          both ? "gap-y-1 @lg:gap-y-0" : "grid-cols-[repeat(auto-fill,minmax(min(100%,18rem),1fr))]",
        )}
      >
        {neighbours.map((n) => (
          <SelectableRow
            key={n.node}
            active={selected === n.node}
            onClick={() => onSelect(n.node)}
            action={
              deviceUuid(n.node) ? (
                <IconTooltip label={openLabel(n.node)}>
                  <RouterButtonLink
                    to={routes.device}
                    params={{ deviceUuid: deviceUuid(n.node)! }}
                    search={{ tab: "network" satisfies DeviceTab }}
                    size="xs"
                    variant="secondary"
                    iconOnly
                    leadingIcon={RiArrowRightUpLine}
                    aria-label={openLabel(n.node)}
                  />
                </IconTooltip>
              ) : (
                <span className="w-8 shrink-0" />
              )
            }
          >
            <span className={cx(columns, "items-center")}>
              <span className={cx("flex min-w-0 flex-col gap-0.5", both && "col-span-full @lg:col-span-1")}>
                <span className="truncate text-body-2-medium text-text-primary">{nodeName(n.node)}</span>
                <span className="flex flex-wrap gap-x-1.5 text-caption-1-regular text-text-tertiary tabular-nums">
                  {n.distanceKm == null ? null : (
                    <>
                      <span>{radio.km(n.distanceKm)}</span>
                      <span aria-hidden>·</span>
                    </>
                  )}
                  {showSources ? (
                    <>
                      <span>{n.sources.map((source) => sourceLabel[source]).join(", ")}</span>
                      <span aria-hidden>·</span>
                    </>
                  ) : null}
                  <RelativeTime iso={n.lastSeen} />
                </span>
              </span>
              {directions.map(({ way, label }) => (
                <SnrLevel key={way} label={label} snr={n[way]} limit={limit} />
              ))}
            </span>
          </SelectableRow>
        ))}
      </ul>
    </div>
  );
}
