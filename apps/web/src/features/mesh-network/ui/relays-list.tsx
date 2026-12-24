import type { DeviceRead, MeshRelay, RfLink } from "@mtt/contracts";
import { cx } from "@mtt/ui/utils/cx";
import { RiCheckLine } from "@remixicon/react";
import { Link } from "@tanstack/react-router";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { StatusCopy } from "@/components/status-copy";
import { routes } from "@/router";
import { confirmedRelays } from "../model";

/** Who passed relayed packets on to each gateway, busiest first, with the registered nodes it could be. */
export function RelaysList({
  relays,
  links,
  nodeName,
  byNode,
}: {
  relays: Array<MeshRelay>;
  links: Array<RfLink>;
  nodeName: (node: number) => string;
  byNode: Map<number, DeviceRead>;
}): ReactElement {
  const { formatMessage } = useIntl();
  const title = formatMessage({
    id: "page.meshes.detail.network.relays.title",
    defaultMessage: "Relays into gateways",
  });
  const heardDirectly = formatMessage({
    id: "page.meshes.detail.network.relays.heardDirectly",
    defaultMessage: "Heard directly by the gateway",
  });
  const sorted = [...relays].sort((x, y) => y.receptions - x.receptions);
  const busiest = sorted[0]?.receptions ?? 0;
  const gatewayLink = (node: number) => {
    const device = byNode.get(node);
    return device ? (
      <Link to={routes.device} params={{ deviceUuid: device.uuid }} className="hover:text-accent-600">
        {nodeName(node)}
      </Link>
    ) : (
      nodeName(node)
    );
  };
  const candidatePill = (node: number, confirmed: boolean) => {
    const device = byNode.get(node);
    const pill = cx(
      "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-caption-1-medium",
      confirmed
        ? "bg-background-secondary-default text-text-primary ring-1 ring-accent-500"
        : "bg-background-primary-default text-text-secondary ring-1 ring-separator-border",
    );
    const body = (
      <>
        {confirmed ? <RiCheckLine className="size-3 text-accent-600" aria-label={heardDirectly} /> : null}
        {nodeName(node)}
      </>
    );
    return device ? (
      <Link
        key={node}
        to={routes.device}
        params={{ deviceUuid: device.uuid }}
        title={confirmed ? heardDirectly : undefined}
        className={cx(pill, "hover:text-accent-600")}
      >
        {body}
      </Link>
    ) : (
      <span key={node} className={pill}>
        {body}
      </span>
    );
  };
  return (
    <div className="flex flex-col gap-3">
      <p className="text-caption-1-regular text-pretty text-text-tertiary">
        {formatMessage({
          id: "page.meshes.detail.network.relays.caption",
          defaultMessage:
            "Last node to pass a packet to a gateway. Only its last byte is known, so it lists the possible nodes; one the gateway also hears directly is the likely match.",
        })}
      </p>
      {sorted.length ? (
        <ul className="oa-arrive flex flex-col gap-1" aria-label={title}>
          {sorted.map((relay) => {
            const candidates = relay.candidates.map((c) => c.node_id);
            const confirmed = confirmedRelays(candidates, relay.gateway_id, links);
            return (
              <li key={`${relay.gateway_id}-${relay.relay}`} className="flex flex-col gap-1.5 rounded-lg px-3 py-2.5">
                <div className="flex items-center justify-between gap-3">
                  <span className="flex min-w-0 items-center gap-2">
                    <span className="shrink-0 rounded-md bg-background-secondary-default px-1.5 py-0.5 font-mono text-caption-1-medium text-text-secondary">
                      ··{relay.relay.toString(16).padStart(2, "0")}
                    </span>
                    <span className="shrink-0 text-text-tertiary" aria-hidden>
                      →
                    </span>
                    <span className="min-w-0 truncate text-body-2-medium text-text-primary">
                      {gatewayLink(relay.gateway_id)}
                    </span>
                  </span>
                  <span className="shrink-0 text-caption-1-regular text-text-secondary tabular-nums">
                    {formatMessage(
                      {
                        id: "page.meshes.detail.network.relays.count",
                        defaultMessage: "{count, plural, one {# reception} other {# receptions}}",
                      },
                      { count: relay.receptions },
                    )}
                  </span>
                </div>
                <span className="h-1 overflow-hidden rounded-full bg-separator-border" aria-hidden>
                  <span
                    className="block h-full w-(--fill) rounded-full bg-accent-500"
                    style={{ "--fill": `${busiest ? Math.max(2, (relay.receptions / busiest) * 100) : 0}%` }}
                  />
                </span>
                {candidates.length ? (
                  <span className="flex flex-wrap items-center gap-1.5">
                    <span className="text-caption-1-regular text-text-tertiary">
                      {formatMessage({
                        id: "page.meshes.detail.network.relays.candidates",
                        defaultMessage: "Could be",
                      })}
                    </span>
                    {candidates.map((node) => candidatePill(node, confirmed.has(node)))}
                  </span>
                ) : (
                  <span className="text-caption-1-regular text-text-tertiary">
                    {formatMessage({
                      id: "page.meshes.detail.network.relays.unregistered",
                      defaultMessage: "No registered node",
                    })}
                  </span>
                )}
              </li>
            );
          })}
        </ul>
      ) : (
        <StatusCopy>
          {formatMessage({
            id: "page.meshes.detail.network.relays.none",
            defaultMessage: "No relayed packets reached a gateway in this range.",
          })}
        </StatusCopy>
      )}
    </div>
  );
}
