export type BlueprintInput = { slot: string; defaultChannel?: string | null };

/** `inputs` maps an algorithm input to `slot:<slot>` or `step:<key>.<output>`; `outputs` an algorithm output to a derived field. */
export type BlueprintStep = {
  key: string;
  order: number;
  functionName: string;
  inputs: Record<string, string>;
  params: Record<string, unknown>;
  outputs: Record<string, string>;
};

/** The derived fields a version writes, in step order. */
export function versionOutputFields(version: { steps: readonly { order: number; outputs: Record<string, string> }[] }): string[] {
  return [...version.steps].sort((a, b) => a.order - b.order).flatMap((step) => Object.values(step.outputs));
}
