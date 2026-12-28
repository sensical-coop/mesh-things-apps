import { cx } from "@mtt/ui/utils";
import type { ReactElement } from "react";
import { FormattedMessage, useIntl } from "react-intl";
import { LAND_PATH } from "./land";
import { LandingSection } from "./section";

type Place = { name: string; x: number; y: number; nameSide: "start" | "end" };

const barcelona: Place = { name: "gw-barcelona", x: 914, y: 284, nameSide: "start" };
const madrid: Place = { name: "madrid-gw", x: 604, y: 354, nameSide: "end" };
const nodes: ReadonlyArray<Place> = [
  { name: "valencia-12", x: 774, y: 414, nameSide: "start" },
  { name: "zaragoza-4", x: 754, y: 264, nameSide: "end" },
  { name: "bilbao-3", x: 644, y: 154, nameSide: "end" },
  { name: "lisbon-2", x: 314, y: 464, nameSide: "end" },
  { name: "sevilla-7", x: 484, y: 554, nameSide: "end" },
  { name: "toulouse-1", x: 874, y: 124, nameSide: "start" },
  { name: "marseille-5", x: 1084, y: 154, nameSide: "start" },
  { name: "palma-9", x: 934, y: 414, nameSide: "start" },
];
const LINKS_PATH =
  "M914 284L774 414M914 284L754 264M914 284L934 414M914 284L874 124M914 284L1084 154M604 354L754 264M604 354L774 414M604 354L484 554M604 354L644 154M314 464L484 554M314 464L604 354M644 154L754 264";

/** A place's square, edged in the page's background to part it from the land. */
function square({ x, y }: Place, size: number) {
  return { x: x - size / 2, y: y - size / 2, width: size, height: size };
}

function namePosition({ x, y, nameSide }: Place, gap: number) {
  return { x: nameSide === "start" ? x + gap : x - gap, y: y + 5, textAnchor: nameSide };
}

export function LandingMap(): ReactElement {
  const { formatMessage } = useIntl();
  return (
    <LandingSection
      heading={<FormattedMessage id="page.home.map.heading" defaultMessage="Map your nodes automatically." />}
      lead={
        <FormattedMessage
          id="page.home.map.lead"
          defaultMessage="Mesh Things finds each gateway and the nodes under it from the traffic they send."
        />
      }
    >
      <div className="landing-plate relative overflow-hidden">
        <svg
          viewBox="0 0 1440 680"
          preserveAspectRatio="xMidYMid slice"
          role="img"
          aria-label={formatMessage({
            id: "page.home.map.label",
            defaultMessage:
              "Sample map: two gateways, in Barcelona and Madrid, linked to eight nodes across Spain, Portugal and southern France",
          })}
          className="landing-map block w-full"
        >
          <pattern id="landing-land" width="10" height="10" patternUnits="userSpaceOnUse">
            <rect width="8" height="8" className="fill-(--landing-land)" />
          </pattern>
          <path d={LAND_PATH} fill="url(#landing-land)" />
          <path d={LINKS_PATH} strokeWidth="2" className="fill-none stroke-accent-500" />
          {[barcelona, madrid].map((gateway) => (
            <g key={gateway.name}>
              <rect {...square(gateway, 36)} className="fill-background-full" />
              <rect {...square(gateway, 28)} className="fill-accent-500" />
              <text
                {...namePosition(gateway, 26)}
                className={cx(
                  "landing-map-name fill-text-primary",
                  gateway === barcelona && "landing-map-gateway-east",
                )}
              >
                {gateway.name}
              </text>
            </g>
          ))}
          {nodes.map((node) => (
            <g key={node.name}>
              <rect {...square(node, 22)} className="fill-background-full" />
              <rect {...square(node, 14)} className="fill-text-primary" />
              <text {...namePosition(node, 19)} className="landing-map-name landing-map-node fill-text-primary">
                {node.name}
              </text>
            </g>
          ))}
        </svg>
        <ul className="landing-note absolute bottom-4 left-4 flex gap-5 rounded-lg border bg-background-full px-4 py-3">
          <li className="flex items-center gap-2.5">
            <span aria-hidden className="size-4 bg-accent-500" />
            {formatMessage({ id: "page.home.map.gateway", defaultMessage: "Gateway" })}
          </li>
          <li className="flex items-center gap-2.5">
            <span aria-hidden className="size-3 bg-text-primary" />
            {formatMessage({ id: "page.home.map.node", defaultMessage: "Node" })}
          </li>
        </ul>
      </div>
    </LandingSection>
  );
}
