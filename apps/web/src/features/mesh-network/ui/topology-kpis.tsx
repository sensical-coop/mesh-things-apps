import { RiFocus3Line, RiRulerLine, RiShareLine } from "@remixicon/react";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { Kpi } from "@/components/kpi/kpi";
import type { LinkPair } from "../model";

const PANEL = "bg-background-secondary-default";

/** The mesh's radio topology at a glance: links heard, the longest of them and the area the nodes cover. */
export function TopologyKpis({
  pairs,
  area,
  nodeName,
}: {
  /** Undefined while the links load. */
  pairs: Array<LinkPair> | undefined;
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
    <div className="oa-arrive grid gap-3 @2xl/page:grid-cols-3" role="group">
      <Kpi
        className={PANEL}
        icon={RiShareLine}
        label={formatMessage({ id: "page.meshes.detail.topology.kpi.links", defaultMessage: "Radio links" })}
        value={pairs ? formatNumber(pairs.length) : dash}
        hint={
          pairs?.length
            ? formatMessage(
                { id: "page.meshes.detail.topology.kpi.linksHint", defaultMessage: "between {nodes, number} nodes" },
                { nodes: new Set(pairs.flatMap((pair) => [pair.a, pair.b])).size },
              )
            : undefined
        }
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
        hint={formatMessage({
          id: "page.meshes.detail.topology.kpi.areaHint",
          defaultMessage: "Spanned by the placed nodes",
        })}
      />
    </div>
  );
}
