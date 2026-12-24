import type { Traceroute } from "@mtt/contracts";
import { RiCheckDoubleLine, RiNodeTree, RiRouteLine } from "@remixicon/react";
import { useMemo } from "react";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { Kpi } from "@/components/kpi/kpi";
import { useFormatters } from "@/hooks/use-formatters";
import { tracerouteSummary } from "../model";

const PANEL = "bg-background-secondary-default";

/** How the loaded traceroutes fared: how many got an answer, how long they run and who carries them. */
export function TracerouteKpis({
  traceroutes,
  nodeName,
}: {
  /** Undefined while they load. */
  traceroutes: Array<Traceroute> | undefined;
  nodeName: (node: number) => string;
}): ReactElement {
  const { formatMessage, formatList } = useIntl();
  const { formatRatio } = useFormatters();
  const dash = formatMessage({ id: "common.format.emDash", defaultMessage: "—" });
  const summary = useMemo(() => (traceroutes ? tracerouteSummary(traceroutes) : null), [traceroutes]);
  const [busiest, ...next] = summary?.relays ?? [];

  return (
    <div className="oa-arrive grid gap-3 @2xl/page:grid-cols-3" role="group">
      <Kpi
        className={PANEL}
        icon={RiCheckDoubleLine}
        label={formatMessage({
          id: "page.meshes.detail.topology.kpi.answered",
          defaultMessage: "Traceroutes answered",
        })}
        value={summary?.total ? formatRatio(summary.complete / summary.total) : dash}
        hint={
          summary?.total
            ? formatMessage(
                {
                  id: "page.meshes.detail.topology.kpi.answeredHint",
                  defaultMessage: "{complete} of the last {total}",
                },
                { complete: summary.complete, total: summary.total },
              )
            : undefined
        }
      />
      <Kpi
        className={PANEL}
        icon={RiRouteLine}
        label={formatMessage({ id: "page.meshes.detail.topology.kpi.typical", defaultMessage: "Typical route" })}
        value={
          summary?.medianHops != null
            ? formatMessage(
                {
                  id: "page.meshes.detail.network.traceroutes.hops",
                  defaultMessage: "{count, plural, =0 {Direct} one {# hop} other {# hops}}",
                },
                { count: summary.medianHops },
              )
            : dash
        }
        hint={formatMessage({
          id: "page.meshes.detail.topology.kpi.typicalHint",
          defaultMessage: "Median of the answered ones",
        })}
      />
      <Kpi
        className={PANEL}
        icon={RiNodeTree}
        label={formatMessage({ id: "page.meshes.detail.topology.kpi.busiestRelay", defaultMessage: "Busiest relay" })}
        value={busiest ? nodeName(busiest.node) : dash}
        hint={
          busiest && summary
            ? [
                formatMessage(
                  {
                    id: "page.meshes.detail.topology.kpi.busiestHint",
                    defaultMessage: "On {routes} of {total} routes",
                  },
                  { routes: busiest.routes, total: summary.total },
                ),
                next.length
                  ? formatMessage(
                      { id: "page.meshes.detail.topology.kpi.thenRelays", defaultMessage: "then {relays}" },
                      { relays: formatList(next.map(({ node }) => nodeName(node))) },
                    )
                  : null,
              ]
                .filter(Boolean)
                .join(" · ")
            : undefined
        }
      />
    </div>
  );
}
