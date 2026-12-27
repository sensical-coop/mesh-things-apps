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

export function orderedSteps<S extends { order: number }>(steps: ReadonlyArray<S>): Array<S> {
  return [...steps].sort((a, b) => a.order - b.order);
}

/** The derived fields a version writes, in step order. */
export function versionOutputFields(version: {
  steps: ReadonlyArray<{ order: number; outputs: Record<string, string> }>;
}): Array<string> {
  return orderedSteps(version.steps).flatMap((step) => Object.values(step.outputs));
}
