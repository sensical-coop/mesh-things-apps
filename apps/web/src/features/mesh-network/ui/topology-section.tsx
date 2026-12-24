import type { DeviceRead, MeshRelay } from "@mtt/contracts";
import { cx } from "@mtt/ui/utils/cx";
import { Button } from "@mtt/ui/vendor/boardui/base/buttons/button";
import { EChartsGraphChart } from "@mtt/ui/vendor/evilcharts/charts/echarts-graph-chart";
import { RiMapLine, RiShareLine } from "@remixicon/react";
import { useNavigate } from "@tanstack/react-router";
import { parseAsStringLiteral, useQueryState } from "nuqs";
import { useMemo, useState } from "react";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { FullScreenDialog } from "@/components/full-screen-dialog";
import { PanelFrame } from "@/components/panel-frame";
import { SkeletonBlock } from "@/components/skeleton-block";
import { StatusCopy } from "@/components/status-copy";
import { deviceTitle } from "@/features/device/model";
import { tokenColor } from "@/lib/token-color";
import { routes } from "@/router";
import {
  hullAreaKm2,
  linkGraph,
  nodeHex,
  nodePositions,
  pairLinks,
  routeCoordinates,
  snrStrength,
  UNKNOWN_NODE,
} from "../model";
import type { MeshStatsRange } from "../model";
import { useMeshLinksQuery, useMeshTraceroutesQuery } from "../queries";
import { LinkList } from "./link-list";
import { LinksMap } from "./links-map";
import { LongestLinksFrame } from "./longest-links-frame";
import { RelaysList } from "./relays-list";
import { TopologyKpis } from "./topology-kpis";
import { TopologySidePanel } from "./topology-side-panel";
import type { TopologyPanel } from "./topology-side-panel";
import { TracerouteKpis } from "./traceroute-kpis";
import { TraceroutePanel } from "./traceroute-panel";

const TRACEROUTE_PAGE = 20;
const LINK_VIEWS = ["graph"] as const;

/** Who hears whom: topology figures, then the links map or graph beside the lists that explain it. */
export function TopologySection({
  meshId,
  range,
  devices,
  relays,
}: {
  meshId: string;
  range: MeshStatsRange;
  devices: Array<DeviceRead>;
  relays: Array<MeshRelay>;
}): ReactElement {
  const { formatMessage, formatNumber } = useIntl();
  const navigate = useNavigate();
  const [linkView, setLinkView] = useQueryState("links", parseAsStringLiteral(LINK_VIEWS));
  const graph = linkView === "graph";
  const [traceLimit, setTraceLimit] = useState(TRACEROUTE_PAGE);
  // One highlight at a time: a traceroute or a single link.
  const [selected, setSelected] = useState<number | null>(null);
  const [selectedLink, setSelectedLink] = useState<string | null>(null);
  const [panel, setPanel] = useState<TopologyPanel>("traceroutes");
  const links = useMeshLinksQuery(meshId, range);
  const traceroutes = useMeshTraceroutesQuery(meshId, traceLimit);

  const byNode = useMemo(() => new Map(devices.map((d) => [d.node_id, d])), [devices]);
  const positions = useMemo(() => nodePositions(devices), [devices]);
  const pairs = useMemo(() => pairLinks(links.data ?? []), [links.data]);
  const nodeName = (node: number) => {
    const device = byNode.get(node);
    if (device) {
      return deviceTitle(device);
    }
    return node === UNKNOWN_NODE
      ? formatMessage({ id: "page.meshes.detail.network.unknownNode", defaultMessage: "Unknown relay" })
      : nodeHex(node);
  };
  const chosen = traceroutes.data?.find((t) => t.id === selected) ?? null;
  const chosenLink = pairs.find((pair) => pair.key === selectedLink) ?? null;
  const highlighted = useMemo(
    () => chosen?.towards ?? (chosenLink ? [chosenLink.a, chosenLink.b] : []),
    [chosen, chosenLink],
  );
  const route = highlighted.length ? routeCoordinates(highlighted, positions) : null;
  const drawn = pairs.filter((pair) => positions.has(pair.a) && positions.has(pair.b)).length;
  const area = hullAreaKm2([...positions.values()]);
  const graphData = useMemo(() => {
    const { nodes, edges } = linkGraph(pairs, highlighted);
    return {
      nodes: nodes.map(({ node, onRoute }) => ({
        id: String(node),
        label: byNode.has(node) ? deviceTitle(byNode.get(node)!) : nodeHex(node),
        emphasis: byNode.get(node)?.is_gateway ?? false,
        muted: !byNode.has(node),
        highlight: onRoute,
      })),
      edges: edges.map((edge) => ({
        source: String(edge.a),
        target: String(edge.b),
        strength: edge.snr == null ? 0 : snrStrength(edge.snr),
        highlight: edge.onRoute,
      })),
    };
  }, [pairs, byNode, highlighted]);
  const snr = (value: number) => formatNumber(value, { maximumFractionDigits: 1 });

  const caption = "text-caption-1-regular text-pretty text-text-tertiary";
  const pickTrace = (id: number) => {
    setSelectedLink(null);
    setSelected((current) => (current === id ? null : id));
  };
  const pickLink = (key: string) => {
    setSelected(null);
    setSelectedLink((current) => (current === key ? null : key));
  };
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
                snr={snr}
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
              <LinkList pairs={pairs} selected={selectedLink} onSelect={pickLink} nodeName={nodeName} snr={snr} />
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
          content: <RelaysList relays={relays} links={links.data ?? []} nodeName={nodeName} byNode={byNode} />,
        },
      }}
    />
  );
  const linksView = (className: string) =>
    graph ? (
      <div className={cx("oa-arrive oa-squircle-inset overflow-hidden bg-background-primary-default", className)}>
        <EChartsGraphChart
          nodes={graphData.nodes}
          edges={graphData.edges}
          color={tokenColor("--oa-primary", "#ff495f")}
          emphasisColor={tokenColor("--color-cyan-200", "#a5f3fc")}
          highlightColor={tokenColor("--color-cyan-500", "#06b6d4")}
          onNodeClick={(id) => {
            const device = byNode.get(Number(id));
            if (device) {
              void navigate({ to: routes.device, params: { deviceUuid: device.uuid } });
            }
          }}
        />
      </div>
    ) : !pairs.length || !positions.size ? (
      <div
        className={cx(
          "oa-squircle-inset flex items-center justify-center bg-background-secondary-default p-6",
          className,
        )}
      >
        <StatusCopy>
          {pairs.length
            ? formatMessage({
                id: "page.meshes.detail.network.links.noPositions",
                defaultMessage: "Links are drawn once both of their nodes have a position.",
              })
            : formatMessage({
                id: "page.meshes.detail.network.links.none",
                defaultMessage: "No radio links heard in this range yet.",
              })}
        </StatusCopy>
      </div>
    ) : (
      <LinksMap pairs={pairs} positions={positions} devices={devices} route={route} className={className} />
    );
  const linksTitle = formatMessage({ id: "page.meshes.detail.network.links.title", defaultMessage: "Radio links" });
  const hidden = pairs.length - drawn;

  return (
    <div className="flex flex-col gap-6 transition-opacity aria-busy:opacity-60" aria-busy={links.isPlaceholderData}>
      <TopologyKpis pairs={links.data ? pairs : undefined} pending={links.isPending} area={area} nodeName={nodeName} />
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
                defaultMessage:
                  "Who hears whom. Bubbles group nearby nodes; thicker lines bundle more links and brighter ones have a better SNR.",
              })
        }
        action={
          pairs.length ? (
            <>
              <Button
                type="button"
                size="small"
                variant="secondary"
                leadingIcon={graph ? RiMapLine : RiShareLine}
                onClick={() => void setLinkView(graph ? null : "graph")}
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
  );
}
