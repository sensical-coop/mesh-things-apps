import { RiFocus3Line, RiRulerLine, RiShareLine } from "@remixicon/react";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { Kpi } from "@/components/kpi/kpi";
import { kpiPlateClass } from "@/components/kpi/kpi-shell";
import { longestLink } from "../model";
import type { LinkPair } from "../model";
import { useRadioFormat } from "../use-radio-format";

export function TopologyKpis({
  pairs,
  pending,
  area,
  nodeName,
}: {
  /** Undefined until the links load. */
  pairs: Array<LinkPair> | undefined;
  pending: boolean;
  area: number | null;
  nodeName: (node: number) => string;
}): ReactElement {
  const { formatMessage, formatNumber } = useIntl();
  const radio = useRadioFormat();
  const blank = pending ? undefined : formatMessage({ id: "common.format.emDash", defaultMessage: "—" });
  const longest = longestLink(pairs ?? []);

  return (
    <div className="oa-arrive grid gap-3 @2xl/page:grid-cols-3" role="group">
      <Kpi
        className={kpiPlateClass}
        icon={RiShareLine}
        label={formatMessage({ id: "page.meshes.detail.topology.kpi.links", defaultMessage: "Radio links" })}
        value={pairs ? formatNumber(pairs.length) : blank}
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
        className={kpiPlateClass}
        icon={RiRulerLine}
        label={formatMessage({ id: "page.meshes.detail.topology.kpi.longest", defaultMessage: "Longest link" })}
        value={longest ? radio.km(longest.distanceKm) : blank}
        hint={longest ? `${nodeName(longest.a)} ↔ ${nodeName(longest.b)}` : undefined}
      />
      <Kpi
        className={kpiPlateClass}
        icon={RiFocus3Line}
        label={formatMessage({ id: "page.meshes.detail.topology.kpi.area", defaultMessage: "Area covered" })}
        value={
          area != null
            ? formatMessage(
                { id: "page.meshes.detail.topology.kpi.km2", defaultMessage: "{area} km²" },
                { area: formatNumber(area, { maximumFractionDigits: area < 10 ? 1 : 0 }) },
              )
            : blank
        }
        hint={formatMessage({
          id: "page.meshes.detail.topology.kpi.areaHint",
          defaultMessage: "Spanned by the placed nodes",
        })}
      />
    </div>
  );
}
