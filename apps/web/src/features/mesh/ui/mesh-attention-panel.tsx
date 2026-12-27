import { Button } from "@mtt/ui/vendor/boardui/base/buttons/button";
import { Alert, AlertAction, AlertDescription, AlertTitle } from "@mtt/ui/vendor/reui/alert";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { MESH_PROBLEMS } from "../model";
import type { MeshAttention, MeshProblem } from "../model";
import { MESH_PROBLEM_LOOK } from "../problem-look";

export type MeshAttentionPanelProps = {
  /** Undefined while the devices load. */
  attention: MeshAttention | undefined;
  /** Lists a problem's devices. */
  onShow: (problem: MeshProblem) => void;
};

/** What is wrong with the mesh's devices, one notice per problem, the worst first. Nothing when all is well. */
export function MeshAttentionPanel({ attention, onShow }: MeshAttentionPanelProps): ReactElement | null {
  const { formatMessage } = useIntl();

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
        const { icon: Icon, variant, label, hint } = MESH_PROBLEM_LOOK[kind];
        return (
          // No alert role: these are there when the page opens, and would all be read out at once.
          // A lone one, or the last of an odd number, takes the whole row.
          // oxlint-disable-next-line jsx-a11y/aria-role -- `undefined` drops the role.
          <Alert key={kind} role={undefined} variant={variant} className="@3xl/page:last:odd:col-span-2">
            <Icon aria-hidden="true" />
            <AlertTitle>
              <h2 className="inline">{formatMessage(label)}</h2>{" "}
              <span className="font-normal tabular-nums">{attention[kind].length}</span>
            </AlertTitle>
            <AlertDescription>{formatMessage(hint, { preset: attention.usualPreset ?? "" })}</AlertDescription>
            <AlertAction>
              <Button
                type="button"
                size="2xs"
                variant="tonal"
                aria-label={formatMessage(
                  { id: "page.meshes.detail.attention.showLabel", defaultMessage: "Show devices: {problem}" },
                  { problem: formatMessage(label) },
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
