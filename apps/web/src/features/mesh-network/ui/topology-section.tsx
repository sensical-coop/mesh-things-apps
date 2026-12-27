import type { DeviceRead } from "@mtt/contracts";
import { Button } from "@mtt/ui/vendor/boardui/base/buttons/button";
import { RiMapLine, RiShareLine } from "@remixicon/react";
import { createParser, useQueryState } from "nuqs";
import { useMemo, useState } from "react";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { FullScreenDialog } from "@/components/full-screen-dialog";
import { PanelFrame } from "@/components/panel-frame";
import { SkeletonBlock } from "@/components/skeleton-block";
import { StatusCopy } from "@/components/status-copy";
import { usualModemPreset } from "@/features/mesh/model";
import { hullAreaKm2, nodePositions, pairLinks, snrLimit } from "../model";
import { useMeshLinksQuery, useMeshStatsQuery, useMeshTraceroutesQuery } from "../queries";
import { useNodeName } from "../use-node-name";
import { useStatsRange } from "../use-stats-range";
import { useTopologySelection } from "../use-topology-selection";
import { LinkList } from "./link-list";
import { LinksView } from "./links-view";
import { LongestLinksFrame } from "./longest-links-frame";
import { RelaysList } from "./relays-list";
import { StatsRangeBar } from "./stats-range-bar";
import { TopologyKpis } from "./topology-kpis";
import { TopologySidePanel } from "./topology-side-panel";
import type { TopologyPanel } from "./topology-side-panel";
import { TracerouteKpis } from "./traceroute-kpis";
import { TraceroutePanel } from "./traceroute-panel";

const TRACEROUTE_PAGE = 20;
// `?links=graph` shows the graph; the map is the default and leaves the URL clean.
const graphParser = createParser({ parse: (value) => value === "graph", serialize: () => "graph" }).withDefault(false);

export function TopologySection({ meshId, devices }: { meshId: string; devices: Array<DeviceRead> }): ReactElement {
  const { formatMessage } = useIntl();
  const [range] = useStatsRange();
  const [graph, setGraph] = useQueryState("links", graphParser);
  const [traceLimit, setTraceLimit] = useState(TRACEROUTE_PAGE);
  const [panel, setPanel] = useState<TopologyPanel>("traceroutes");
  // The same query as the Traffic tab, so switching tabs reuses its cached figures for the relays.
  const stats = useMeshStatsQuery(meshId, range);
  const links = useMeshLinksQuery(meshId, range);
  const traceroutes = useMeshTraceroutesQuery(meshId, traceLimit);

  const byNode = useMemo(() => new Map(devices.map((d) => [d.node_id, d])), [devices]);
  const positions = useMemo(() => nodePositions(devices), [devices]);
  const pairs = useMemo(() => pairLinks(links.data ?? []), [links.data]);
  const nodeName = useNodeName(byNode);
  const limit = snrLimit(usualModemPreset(devices));
  const { selected, selectedLink, chosen, highlighted, route, pickTrace, pickLink } = useTopologySelection(
    pairs,
    traceroutes.data,
    positions,
  );
  const drawn = pairs.filter((pair) => positions.has(pair.a) && positions.has(pair.b)).length;
  const area = hullAreaKm2([...positions.values()]);

  const caption = "text-caption-1-regular text-pretty text-text-tertiary";
  const sidePanel = (fullScreen: boolean) => (
    <TopologySidePanel
      value={panel}
      onValueChange={setPanel}
      className={fullScreen ? "min-h-96 lg:h-full" : "max-h-152"}
      panels={{
        traceroutes: {
          label: formatMessage({ id: "page.meshes.detail.network.traceroutes.title", defaultMessage: "Traceroutes" }),
          content: (
            <div className="flex flex-col gap-3">
              <p className={caption}>
                {formatMessage({
                  id: "page.meshes.detail.network.traceroutes.description",
                  defaultMessage: "Select one to draw its route on the map or graph.",
                })}
              </p>
              <TraceroutePanel
                traceroutes={traceroutes}
                limit={traceLimit}
                onMore={() => setTraceLimit((n) => n + TRACEROUTE_PAGE)}
                selected={selected}
                onSelect={pickTrace}
                route={chosen && route && !graph ? { shown: route.length, total: chosen.towards.length } : null}
                nodeName={nodeName}
                snrLimit={limit}
              />
            </div>
          ),
        },
        longest: {
          label: formatMessage({ id: "page.meshes.detail.network.links.tab", defaultMessage: "Links" }),
          content: pairs.length ? (
            <div className="flex flex-col gap-3">
              <p className={caption}>
                {formatMessage({
                  id: "page.meshes.detail.network.links.select",
                  defaultMessage: "Every link heard, longest first. Select one to draw it on the map or graph.",
                })}
              </p>
              <LinkList pairs={pairs} selected={selectedLink} onSelect={pickLink} nodeName={nodeName} limit={limit} />
            </div>
          ) : (
            <StatusCopy>
              {formatMessage({
                id: "page.meshes.detail.network.links.none",
                defaultMessage: "No radio links heard in this range yet.",
              })}
            </StatusCopy>
          ),
        },
        relays: {
          label: formatMessage({ id: "page.meshes.detail.network.relays.tab", defaultMessage: "Relays" }),
          content: (
            <RelaysList
              relays={stats.data?.relays ?? []}
              links={links.data ?? []}
              nodeName={nodeName}
              byNode={byNode}
            />
          ),
        },
      }}
    />
  );
  const linksView = (className: string) => (
    <LinksView
      graph={graph}
      pairs={pairs}
      positions={positions}
      byNode={byNode}
      highlighted={highlighted}
      route={route}
      limit={limit}
      className={className}
    />
  );
  const linksTitle = formatMessage({ id: "page.meshes.detail.network.links.title", defaultMessage: "Radio links" });
  const hidden = pairs.length - drawn;

  return (
    <div className="flex flex-col gap-6">
      <StatsRangeBar
        title={formatMessage({ id: "page.meshes.detail.tabs.topology", defaultMessage: "Topology" })}
        description={formatMessage({
          id: "page.meshes.detail.topology.scope",
          defaultMessage: "Links and relays heard in the selected range; traceroutes from the last 30 days.",
        })}
      />
      <div className="flex flex-col gap-6 transition-opacity aria-busy:opacity-60" aria-busy={links.isPlaceholderData}>
        <TopologyKpis
          pairs={links.data ? pairs : undefined}
          pending={links.isPending}
          area={area}
          nodeName={nodeName}
        />
        <TracerouteKpis traceroutes={traceroutes.data} pending={traceroutes.isPending} nodeName={nodeName} />
        <PanelFrame
          title={linksTitle}
          description={
            graph
              ? formatMessage({
                  id: "page.meshes.detail.network.links.graphDescription",
                  defaultMessage: "Who hears whom, every node heard included; thicker lines have a better SNR.",
                })
              : formatMessage({
                  id: "page.meshes.detail.network.links.mapDescription",
                  defaultMessage: "Who hears whom. Thicker lines bundle more links.",
                })
          }
          action={
            pairs.length ? (
              <>
                <Button
                  type="button"
                  size="xs"
                  variant="secondary"
                  leadingIcon={graph ? RiMapLine : RiShareLine}
                  onClick={() => void setGraph(!graph)}
                >
                  {graph
                    ? formatMessage({ id: "page.meshes.detail.network.links.showMap", defaultMessage: "Map" })
                    : formatMessage({ id: "page.meshes.detail.network.links.showGraph", defaultMessage: "Graph" })}
                </Button>
                <FullScreenDialog title={linksTitle}>
                  <div className="grid h-full min-h-0 grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_24rem]">
                    {linksView("h-full min-h-96")}
                    {sidePanel(true)}
                  </div>
                </FullScreenDialog>
              </>
            ) : undefined
          }
        >
          {links.isPending ? (
            <SkeletonBlock className="h-152" />
          ) : (
            <div className="flex flex-col gap-2">
              <div className="grid grid-cols-1 gap-4 @3xl:grid-cols-[minmax(0,1fr)_22rem]">
                {linksView("h-[38rem]")}
                {sidePanel(false)}
              </div>
              {hidden > 0 && positions.size > 0 && !graph ? (
                <p className={caption}>
                  {formatMessage(
                    {
                      id: "page.meshes.detail.network.links.hidden",
                      defaultMessage:
                        "{hidden,plural,one{# link isn't drawn: one of its nodes has no position.} other{# links aren't drawn: one of their nodes has no position.}}",
                    },
                    { hidden },
                  )}
                </p>
              ) : null}
            </div>
          )}
        </PanelFrame>
        {links.isPending ? null : <LongestLinksFrame pairs={pairs} nodeName={nodeName} />}
      </div>
    </div>
  );
}
