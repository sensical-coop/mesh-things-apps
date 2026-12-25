import { RiNodeTree } from "@remixicon/react";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { RouterButtonLink } from "@/components/router-button-link";
import { StatusCopy } from "@/components/status-copy";
import { routes } from "@/router";

type Point = readonly [x: number, y: number];

const CENTER: Point = [240, 150];
const NEAR: ReadonlyArray<Point> = [
  [168, 112],
  [252, 68],
  [322, 124],
  [298, 214],
  [182, 212],
];
/** The outer nodes, each with the near node it hears. */
const FAR: ReadonlyArray<{ at: Point; via: Point }> = [
  { at: [88, 76], via: NEAR[0]! },
  { at: [84, 176], via: NEAR[0]! },
  { at: [174, 30], via: NEAR[1]! },
  { at: [336, 36], via: NEAR[1]! },
  { at: [404, 92], via: NEAR[2]! },
  { at: [402, 188], via: NEAR[2]! },
  { at: [364, 262], via: NEAR[3]! },
  { at: [236, 270], via: NEAR[3]! },
  { at: [112, 258], via: NEAR[4]! },
];

function MeshLink({ from, to, delay, className }: { from: Point; to: Point; delay: number; className: string }) {
  return (
    <line
      x1={from[0]}
      y1={from[1]}
      x2={to[0]}
      y2={to[1]}
      pathLength={1}
      strokeWidth={1.5}
      className={className}
      style={{ "--delay": `${delay}ms` }}
    />
  );
}

/** A mesh building itself: the centre calls, the near nodes answer, and they reach the far ones. */
function MeshDrawing(): ReactElement {
  return (
    <svg viewBox="0 0 480 300" fill="none" aria-hidden className="h-auto w-full max-w-lg">
      {[84, 142].map((r) => (
        <circle key={r} cx={CENTER[0]} cy={CENTER[1]} r={r} strokeDasharray="2 6" className="stroke-separator-border" />
      ))}
      <circle cx={CENTER[0]} cy={CENTER[1]} r={142} strokeWidth={1.5} className="mesh-wave stroke-oa-primary" />
      {FAR.map(({ at, via }, index) => (
        <MeshLink
          key={at.join()}
          from={via}
          to={at}
          delay={900 + index * 60}
          className="mesh-link stroke-text-tertiary"
        />
      ))}
      {NEAR.map((at, index) => (
        <MeshLink
          key={at.join()}
          from={CENTER}
          to={at}
          delay={250 + index * 60}
          className="mesh-link stroke-oa-primary"
        />
      ))}
      {FAR.map(({ at }, index) => (
        <circle
          key={at.join()}
          cx={at[0]}
          cy={at[1]}
          r={6}
          strokeWidth={1.5}
          className="mesh-node fill-background-primary-default stroke-text-tertiary"
          style={{ "--delay": `${1250 + index * 60}ms` }}
        />
      ))}
      {NEAR.map((at, index) => (
        <circle
          key={at.join()}
          cx={at[0]}
          cy={at[1]}
          r={8}
          strokeWidth={2}
          className="mesh-node fill-background-primary-default stroke-oa-primary"
          style={{ "--delay": `${600 + index * 60}ms` }}
        />
      ))}
      <rect x={CENTER[0] - 28} y={CENTER[1] - 28} width={56} height={56} rx={16} className="fill-oa-primary" />
      <RiNodeTree x={CENTER[0] - 14} y={CENTER[1] - 14} size={28} className="text-text-white" />
    </svg>
  );
}

/** Home for someone with no mesh of their own. */
export function NoMeshes(): ReactElement {
  const { formatMessage } = useIntl();
  return (
    <div className="flex min-h-[65svh] flex-col items-center justify-center text-center">
      <MeshDrawing />
      <h2 className="mt-6 text-title-3-semibold text-text-primary">
        {formatMessage({ id: "page.overview.noneTitle", defaultMessage: "You have no meshes yet" })}
      </h2>
      <StatusCopy className="mt-2 max-w-sm text-pretty">
        {formatMessage({
          id: "page.overview.none",
          defaultMessage: "Create one, or open a public one, from the list of meshes.",
        })}
      </StatusCopy>
      <RouterButtonLink to={routes.meshes} size="small" className="mt-6">
        {formatMessage({ id: "page.overview.toMeshes", defaultMessage: "Go to meshes" })}
      </RouterButtonLink>
    </div>
  );
}
