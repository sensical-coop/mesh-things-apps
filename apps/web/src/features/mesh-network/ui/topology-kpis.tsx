import { RiFocus3Line, RiMapPin2Line, RiRulerLine, RiShareLine } from "@remixicon/react";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { Kpi } from "@/components/kpi/kpi";
import type { LinkPair } from "../model";

const PANEL = "bg-background-secondary-default";

/** The mesh's radio topology at a glance: links heard, nodes placed, the longest link and the area covered. */
export function TopologyKpis({
  pairs,
  drawn,
  positioned,
  devices,
  area,
  nodeName,
}: {
  /** Undefined while the links load. */
  pairs: LinkPair[] | undefined;
  drawn: number;
  positioned: number;
  devices: number;
  area: number | null;
  nodeName: (node: number) => string;
}): ReactElement {
  const { formatMessage, formatNumber } = useIntl();
  const dash = formatMessage({ id: "common.format.emDash", defaultMessage: "—" });
  const longest = (pairs ?? []).reduce<LinkPair | null>(
    (best, pair) => (pair.distanceKm != null && (!best || pair.distanceKm > best.distanceKm!) ? pair : best),
    null,
  );

  return (
    <div className="oa-arrive grid gap-3 sm:grid-cols-2 lg:grid-cols-4" role="group">
      <Kpi
        className={PANEL}
        icon={RiShareLine}
        label={formatMessage({ id: "page.meshes.detail.topology.kpi.links", defaultMessage: "Radio links" })}
        value={pairs ? formatNumber(pairs.length) : dash}
        hint={
          pairs
            ? formatMessage({ id: "page.meshes.detail.topology.kpi.linksHint", defaultMessage: "{drawn} drawn on the map" }, { drawn })
            : undefined
        }
      />
      <Kpi
        className={PANEL}
        icon={RiMapPin2Line}
        label={formatMessage({ id: "page.meshes.detail.topology.kpi.positioned", defaultMessage: "Placed nodes" })}
        value={formatNumber(positioned)}
        hint={formatMessage(
          {
            id: "page.meshes.detail.topology.kpi.positionedHint",
            defaultMessage: "of {devices}; a link is drawn once both ends have a position",
          },
          { devices },
        )}
      />
      <Kpi
        className={PANEL}
        icon={RiRulerLine}
        label={formatMessage({ id: "page.meshes.detail.topology.kpi.longest", defaultMessage: "Longest link" })}
        value={
          longest
            ? formatMessage(
                { id: "page.meshes.detail.topology.kpi.km", defaultMessage: "{km} km" },
                { km: formatNumber(longest.distanceKm!, { maximumFractionDigits: 1 }) },
              )
            : dash
        }
        hint={longest ? `${nodeName(longest.a)} ↔ ${nodeName(longest.b)}` : undefined}
      />
      <Kpi
        className={PANEL}
        icon={RiFocus3Line}
        label={formatMessage({ id: "page.meshes.detail.topology.kpi.area", defaultMessage: "Area covered" })}
        value={
          area != null
            ? formatMessage(
                { id: "page.meshes.detail.topology.kpi.km2", defaultMessage: "{area} km²" },
                { area: formatNumber(area, { maximumFractionDigits: area < 10 ? 1 : 0 }) },
              )
            : dash
        }
        hint={formatMessage({ id: "page.meshes.detail.topology.kpi.areaHint", defaultMessage: "Spanned by the placed nodes" })}
      />
    </div>
  );
}
