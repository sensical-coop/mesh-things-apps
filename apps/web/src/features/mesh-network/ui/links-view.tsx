import type { DeviceRead } from "@mtt/contracts";
import { cx } from "@mtt/ui/utils";
import { EChartsGraphChart } from "@mtt/ui/vendor/evilcharts/charts/echarts-graph-chart";
import { useNavigate } from "@tanstack/react-router";
import { useMemo } from "react";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { useMapColors } from "@/components/map/map-colors";
import { StatusCopy } from "@/components/status-copy";
import { routes } from "@/router";
import { linkGraph, nodeLabel, snrStrength } from "../model";
import type { LinkPair } from "../model";
import { LinksMap } from "./links-map";

/** The links as a map, or as a graph of every node heard, with a note instead when there is nothing to draw. */
export function LinksView({
  graph,
  pairs,
  positions,
  devices,
  byNode,
  highlighted,
  route,
  className,
}: {
  graph: boolean;
  pairs: Array<LinkPair>;
  positions: Map<number, [number, number]>;
  devices: Array<DeviceRead>;
  byNode: Map<number, DeviceRead>;
  /** The nodes of the selected route or link. */
  highlighted: Array<number>;
  route: Array<[number, number]> | null;
  className: string;
}): ReactElement {
  const { formatMessage } = useIntl();
  const navigate = useNavigate();
  const colors = useMapColors();
  const graphData = useMemo(() => {
    const { nodes, edges } = linkGraph(pairs, highlighted);
    return {
      nodes: nodes.map(({ node, onRoute }) => ({
        id: String(node),
        label: nodeLabel(byNode.get(node), node),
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

  if (graph) {
    return (
      <div className={cx("oa-arrive oa-squircle-inset overflow-hidden bg-background-primary-default", className)}>
        <EChartsGraphChart
          nodes={graphData.nodes}
          edges={graphData.edges}
          color={colors.accent}
          emphasisColor={colors.routeLight}
          highlightColor={colors.route}
          onNodeClick={(id) => {
            const device = byNode.get(Number(id));
            if (device) {
              void navigate({ to: routes.device, params: { deviceUuid: device.uuid } });
            }
          }}
        />
      </div>
    );
  }
  if (!pairs.length || !positions.size) {
    return (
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
    );
  }
  return <LinksMap pairs={pairs} positions={positions} devices={devices} route={route} className={className} />;
}
