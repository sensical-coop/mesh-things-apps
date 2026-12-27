import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { PanelFrame } from "@/components/panel-frame";
import { StatusCopy } from "@/components/status-copy";
import type { LinkPair } from "../model";
import { RankedBars } from "./ranked-bars";

const LONGEST_LINKS = 10;

export function LongestLinksFrame({
  pairs,
  nodeName,
}: {
  pairs: Array<LinkPair>;
  nodeName: (node: number) => string;
}): ReactElement {
  const { formatMessage, formatNumber } = useIntl();
  const title = formatMessage({ id: "page.meshes.detail.network.longest.title", defaultMessage: "Longest links" });
  // pairLinks sorts longest first.
  const rows = pairs
    .flatMap((pair) => (pair.distanceKm == null ? [] : [{ pair, km: pair.distanceKm }]))
    .slice(0, LONGEST_LINKS)
    .map(({ pair, km }) => ({
      key: pair.key,
      label: `${nodeName(pair.a)} ↔ ${nodeName(pair.b)}`,
      value: Math.round(km * 10) / 10,
    }));

  return (
    <PanelFrame
      title={title}
      description={formatMessage({
        id: "page.meshes.detail.network.longest.description",
        defaultMessage: "Straight-line distance between nodes that heard each other directly.",
      })}
    >
      {rows.length ? (
        <RankedBars
          label={title}
          measure={formatMessage({
            id: "page.meshes.detail.network.longest.distance",
            defaultMessage: "Distance (km)",
          })}
          rows={rows}
          describe={(km) => `${formatNumber(km)} km`}
        />
      ) : (
        <StatusCopy>
          {formatMessage({
            id: "page.meshes.detail.network.links.noPositions",
            defaultMessage: "Links are drawn once both of their nodes have a position.",
          })}
        </StatusCopy>
      )}
    </PanelFrame>
  );
}
