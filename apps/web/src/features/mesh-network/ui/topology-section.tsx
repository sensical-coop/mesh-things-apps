import type { DeviceRead, MeshRelay } from "@mtt/contracts";
import { EChartsGraphChart } from "@mtt/ui/components/evilcharts/charts/echarts-graph-chart";
import { Button } from "@mtt/ui/components/base/buttons/button";
import { Frame, FrameDescription, FrameHeader, FramePanel, FrameTitle } from "@mtt/ui/reui/frame";
import { cx } from "@mtt/ui/utils/cx";
import { RiMapLine, RiShareLine } from "@remixicon/react";
import { useQuery } from "@tanstack/react-query";
import { parseAsStringLiteral, useQueryState } from "nuqs";
import { useNavigate } from "@tanstack/react-router";
import { routes } from "@/router";
import { type ReactElement, useMemo, useState } from "react";
import { useIntl } from "react-intl";
import { FullScreenDialog } from "@/components/full-screen-dialog";
import { SkeletonRows } from "@/components/skeleton-rows";
import { StatusCopy } from "@/components/status-copy";
import { deviceTitle } from "@/features/device/model";
import { meshRepository } from "@/features/mesh/repository";
import {
  LINK_WINDOWS,
  type MeshStatsRange,
  hullAreaKm2,
  linkGraph,
  nodeHex,
  nodePositions,
  pairLinks,
  routeCoordinates,
  snrStrength,
} from "../model";
import { tokenColor } from "../token-color";
import { LinksMap } from "./links-map";
import { RankedBars, type RankedBar } from "./ranked-bars";
import { RelaysFrame } from "./relays-frame";
import { TopologyKpis } from "./topology-kpis";
import { TraceroutePanel } from "./traceroute-panel";

const REFRESH_MS = 60_000;
const TRACEROUTE_PAGE = 20;
const LONGEST_LINKS = 10;
const LINK_VIEWS = ["graph"] as const;

/** Who hears whom: topology figures, the links map or graph, the longest links and the traceroutes heard on the mesh. */
export function TopologySection({
  meshId,
  range,
  devices,
  relays,
}: {
  meshId: string;
  range: MeshStatsRange;
  devices: DeviceRead[];
  relays: MeshRelay[];
}): ReactElement {
  const { formatMessage, formatNumber } = useIntl();
  const navigate = useNavigate();
  const [linkView, setLinkView] = useQueryState("links", parseAsStringLiteral(LINK_VIEWS));
  const graph = linkView === "graph";
  const [traceLimit, setTraceLimit] = useState(TRACEROUTE_PAGE);
  const [selected, setSelected] = useState<number | null>(null);
  const links = useQuery({
    ...meshRepository.links(meshId, { since: LINK_WINDOWS[range] }),
    refetchInterval: REFRESH_MS,
  });
  const traceroutes = useQuery({
    ...meshRepository.traceroutes(meshId, { limit: traceLimit }),
    refetchInterval: REFRESH_MS,
  });

  const byNode = useMemo(() => new Map(devices.map((d) => [d.node_id, d])), [devices]);
  const positions = useMemo(() => nodePositions(devices), [devices]);
  const pairs = useMemo(() => pairLinks(links.data ?? []), [links.data]);
  const nodeName = (node: number) => {
    const device = byNode.get(node);
    return device ? deviceTitle(device) : nodeHex(node);
  };
  const chosen = traceroutes.data?.find((t) => t.id === selected) ?? null;
  const route = chosen ? routeCoordinates(chosen.towards, positions) : null;
  const drawn = pairs.filter((pair) => positions.has(pair.a) && positions.has(pair.b)).length;
  const area = hullAreaKm2([...positions.values()]);
  const graphData = useMemo(() => {
    const { nodes, edges } = linkGraph(pairs, chosen?.towards ?? []);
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
  }, [pairs, byNode, chosen]);
  const snr = (value: number) => formatNumber(value, { maximumFractionDigits: 1 });

  const longest: RankedBar[] = pairs
    .filter((pair) => pair.distanceKm != null)
    .slice(0, LONGEST_LINKS)
    .map((pair) => ({
      key: pair.key,
      label: `${nodeName(pair.a)} ↔ ${nodeName(pair.b)}`,
      value: pair.distanceKm!,
      display: formatMessage(
        { id: "page.meshes.detail.network.links.distanceSnr", defaultMessage: "{km} km · {snr} dB" },
        { km: formatNumber(pair.distanceKm!, { maximumFractionDigits: 1 }), snr: snr(pair.snr) },
      ),
    }));

  const traceroutePanel = (
    <TraceroutePanel
      traceroutes={traceroutes}
      limit={traceLimit}
      onMore={() => setTraceLimit((n) => n + TRACEROUTE_PAGE)}
      selected={selected}
      onSelect={(id) => setSelected((current) => (current === id ? null : id))}
      route={chosen && route && !graph ? { shown: route.length, total: chosen.towards.length } : null}
      nodeName={nodeName}
      snr={snr}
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
            if (device) void navigate({ to: routes.device, params: { deviceUuid: device.uuid } });
          }}
        />
      </div>
    ) : (
      <LinksMap pairs={pairs} positions={positions} devices={devices} route={route} className={className} />
    );
  const linksTitle = formatMessage({ id: "page.meshes.detail.network.links.title", defaultMessage: "Radio links" });
  const tracerouteTitle = formatMessage({
    id: "page.meshes.detail.network.traceroutes.title",
    defaultMessage: "Traceroutes",
  });
  const showLinks = Boolean(links.data && (positions.size || graph));

  return (
    <>
      <TopologyKpis
        pairs={links.data ? pairs : undefined}
        drawn={drawn}
        positioned={positions.size}
        devices={devices.length}
        area={area}
        nodeName={nodeName}
      />
      <Frame className="shadow-card">
        <FrameHeader>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div className="flex min-w-0 flex-col gap-1">
              <FrameTitle>{linksTitle}</FrameTitle>
              <FrameDescription>
                {graph
                  ? formatMessage({
                      id: "page.meshes.detail.network.links.graphDescription",
                      defaultMessage: "Who hears whom, every node heard included; thicker lines have a better SNR.",
                    })
                  : formatMessage({
                      id: "page.meshes.detail.network.links.mapDescription",
                      defaultMessage:
                        "Who hears whom, weighted by SNR. Nearby nodes merge into bubbles and their links into thicker lines; zoom in to split them.",
                    })}
              </FrameDescription>
            </div>
            <div className="flex shrink-0 flex-wrap gap-2 sm:justify-end">
              {pairs.length ? (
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
              ) : null}
              {showLinks ? (
                <FullScreenDialog title={linksTitle}>
                  <div className="grid h-full min-h-0 grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_22rem]">
                    {linksView("h-full min-h-96")}
                    <section className="flex min-h-0 min-w-0 flex-col gap-2" aria-label={tracerouteTitle}>
                      <h3 className="text-body-medium text-text-primary">{tracerouteTitle}</h3>
                      <div className="min-h-0 flex-1 overflow-y-auto pe-1">{traceroutePanel}</div>
                    </section>
                  </div>
                </FullScreenDialog>
              ) : null}
            </div>
          </div>
        </FrameHeader>
        <FramePanel>
          {links.isPending ? <SkeletonRows rows={2} /> : null}
          {showLinks ? linksView("h-96") : null}
          {links.data && !positions.size && !graph ? (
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
          ) : null}
        </FramePanel>
      </Frame>
      <div className="grid gap-6 lg:grid-cols-2">
        <Frame className="shadow-card">
          <FrameHeader>
            <FrameTitle>
              {formatMessage({ id: "page.meshes.detail.network.longest.title", defaultMessage: "Longest links" })}
            </FrameTitle>
            <FrameDescription>
              {formatMessage({
                id: "page.meshes.detail.network.longest.description",
                defaultMessage: "Distance between nodes that heard each other, and their best SNR.",
              })}
            </FrameDescription>
          </FrameHeader>
          <FramePanel>
            {longest.length ? (
              <RankedBars
                rows={longest}
                label={formatMessage({ id: "page.meshes.detail.network.longest.title", defaultMessage: "Longest links" })}
              />
            ) : (
              <StatusCopy>
                {formatMessage({
                  id: "page.meshes.detail.network.links.noPositions",
                  defaultMessage: "Links are drawn once both of their nodes have a position.",
                })}
              </StatusCopy>
            )}
          </FramePanel>
        </Frame>
        <Frame className="shadow-card">
          <FrameHeader>
            <FrameTitle>{tracerouteTitle}</FrameTitle>
            <FrameDescription>
              {formatMessage({
                id: "page.meshes.detail.network.traceroutes.description",
                defaultMessage: "Select one to draw its route on the map or graph.",
              })}
            </FrameDescription>
          </FrameHeader>
          <FramePanel>{traceroutePanel}</FramePanel>
        </Frame>
      </div>
      <RelaysFrame relays={relays} links={links.data ?? []} nodeName={nodeName} byNode={byNode} />
    </>
  );
}
