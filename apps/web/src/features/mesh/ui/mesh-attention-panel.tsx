import { Button } from "@mtt/ui/vendor/boardui/base/buttons/button";
import { Alert, AlertAction, AlertDescription, AlertTitle } from "@mtt/ui/vendor/reui/alert";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { MESH_PROBLEMS } from "../model";
import type { MeshAttention, MeshProblem } from "../model";
import { MESH_PROBLEM_ICONS } from "../problem-look";
import { useMeshProblemLabels } from "../use-mesh-problem-labels";

const VARIANTS: Partial<Record<MeshProblem, "destructive" | "warning">> = {
  gatewaysDown: "destructive",
  wentQuiet: "warning",
  mismatched: "warning",
  offPreset: "warning",
};

export type MeshAttentionPanelProps = {
  /** Undefined while the devices load. */
  attention: MeshAttention | undefined;
  /** Lists a problem's devices. */
  onShow: (problem: MeshProblem) => void;
};

/** What is wrong with the mesh's devices, one notice per problem, the worst first. Nothing when all is well. */
export function MeshAttentionPanel({ attention, onShow }: MeshAttentionPanelProps): ReactElement | null {
  const { formatMessage } = useIntl();
  const labels = useMeshProblemLabels();
  const usualPreset = attention?.usualPreset;
  const hints: Record<MeshProblem, string> = {
    gatewaysDown: formatMessage({
      id: "page.meshes.detail.attention.gatewaysDownHint",
      defaultMessage: "What only they hear doesn't reach the mesh.",
    }),
    wentQuiet: formatMessage({
      id: "page.meshes.detail.attention.wentQuietHint",
      defaultMessage: "Battery, range or switched off.",
    }),
    mismatched: formatMessage({
      id: "page.meshes.detail.attention.mismatchedHint",
      defaultMessage: "Some of their readings are lost or misread.",
    }),
    offPreset: formatMessage(
      {
        id: "page.meshes.detail.attention.offPresetHint",
        defaultMessage: "The rest, on {preset}, can't hear them.",
      },
      { preset: usualPreset ?? "" },
    ),
    blocked: formatMessage({
      id: "page.meshes.detail.attention.blockedHint",
      defaultMessage: "Their packets are dropped.",
    }),
    longSilent: formatMessage({
      id: "page.meshes.detail.attention.longSilentHint",
      defaultMessage: "On a public mesh, mostly nodes passing through.",
    }),
  };

  const problems = attention ? MESH_PROBLEMS.filter((kind) => attention[kind].length > 0) : [];
  if (!attention || problems.length === 0) {
    return null;
  }

  return (
    <section
      aria-label={formatMessage({ id: "page.meshes.detail.attention.title", defaultMessage: "Needs attention" })}
      className="grid gap-2 @3xl/page:grid-cols-2"
    >
      {problems.map((kind) => {
        const Icon = MESH_PROBLEM_ICONS[kind];
        return (
          // No alert role: these are there when the page opens, and would all be read out at once.
          // A lone one, or the last of an odd number, takes the whole row.
          <Alert key={kind} role={undefined} variant={VARIANTS[kind]} className="@3xl/page:last:odd:col-span-2">
            <Icon aria-hidden="true" />
            <AlertTitle>
              <h2 className="inline">{labels[kind]}</h2>{" "}
              <span className="font-normal tabular-nums">{attention[kind].length}</span>
            </AlertTitle>
            <AlertDescription>{hints[kind]}</AlertDescription>
            <AlertAction>
              <Button
                type="button"
                size="2xs"
                variant="tonal"
                aria-label={formatMessage(
                  { id: "page.meshes.detail.attention.showLabel", defaultMessage: "Show devices: {problem}" },
                  { problem: labels[kind] },
                )}
                onClick={() => onShow(kind)}
              >
                {formatMessage({ id: "page.meshes.detail.attention.show", defaultMessage: "Show devices" })}
              </Button>
            </AlertAction>
          </Alert>
        );
      })}
    </section>
  );
}
