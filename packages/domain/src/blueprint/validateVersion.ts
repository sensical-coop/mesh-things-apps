import { AlgorithmMode, algorithmNamed } from "../algorithm/Algorithm.ts";
import type { AlgorithmSpec } from "../algorithm/Algorithm.ts";
import type { BlueprintInput, BlueprintStep } from "./Blueprint.ts";
import { orderedSteps } from "./Blueprint.ts";
import { NAME_PATTERN, parseRef, STEP_PREFIX } from "./refs.ts";

/** What the registry refuses in a version, one problem per offending name. The API stays the judge. */
export type VersionProblem =
  | { kind: "noSteps" }
  | { kind: "slotName"; slot: string }
  | { kind: "slotTwice"; slot: string }
  | { kind: "slotUnused"; slot: string }
  | { kind: "stepKey"; key: string }
  | { kind: "stepKeyTwice"; key: string }
  | { kind: "unknownAlgorithm"; key: string; name: string }
  | { kind: "notPointwise"; key: string; name: string }
  | { kind: "inputUnset"; key: string; input: string }
  | { kind: "paramRequired"; key: string; param: string }
  | { kind: "noOutput"; key: string }
  | { kind: "fieldName"; key: string; field: string }
  | { kind: "fieldTwice"; field: string };

export function versionProblems(
  inputs: ReadonlyArray<Pick<BlueprintInput, "slot">>,
  steps: ReadonlyArray<BlueprintStep>,
  catalog: ReadonlyArray<AlgorithmSpec>,
): Array<VersionProblem> {
  const found: Array<VersionProblem> = [];
  if (!steps.length) {
    found.push({ kind: "noSteps" });
  }
  const slots = inputs.map((entry) => entry.slot);
  for (const [i, slot] of slots.entries()) {
    if (!NAME_PATTERN.test(slot)) {
      found.push({ kind: "slotName", slot });
    } else if (slots.indexOf(slot) !== i) {
      found.push({ kind: "slotTwice", slot });
    }
  }
  const keys = new Set<string>();
  const produced = new Set<string>();
  const fields = new Set<string>();
  const usedSlots = new Set<string>();
  for (const step of orderedSteps(steps)) {
    const { key } = step;
    if (!NAME_PATTERN.test(key)) {
      found.push({ kind: "stepKey", key });
    } else if (keys.has(key)) {
      found.push({ kind: "stepKeyTwice", key });
    }
    keys.add(key);
    const spec = algorithmNamed(catalog, step.functionName);
    if (!spec) {
      found.push({ kind: "unknownAlgorithm", key, name: step.functionName });
    } else {
      if (spec.mode !== AlgorithmMode.Pointwise) {
        found.push({ kind: "notPointwise", key, name: spec.name });
      }
      for (const input of spec.inputs) {
        const ref = step.inputs[input] ?? "";
        const parsed = parseRef(ref);
        if (parsed?.kind === "slot" && slots.includes(parsed.slot)) {
          usedSlots.add(parsed.slot);
        } else if (!(ref.startsWith(STEP_PREFIX) && produced.has(ref.slice(STEP_PREFIX.length)))) {
          found.push({ kind: "inputUnset", key, input });
        }
      }
      for (const param of spec.params) {
        if (!param.calibration && param.required && !(param.name in step.params)) {
          found.push({ kind: "paramRequired", key, param: param.name });
        }
      }
    }
    const outputs = Object.entries(step.outputs);
    if (!outputs.length) {
      found.push({ kind: "noOutput", key });
    }
    for (const [output, field] of outputs) {
      if (!NAME_PATTERN.test(field)) {
        found.push({ kind: "fieldName", key, field });
      } else if (fields.has(field)) {
        found.push({ kind: "fieldTwice", field });
      }
      fields.add(field);
      produced.add(`${key}.${output}`);
    }
  }
  // A slot that is misnamed already has its own problem.
  for (const slot of slots) {
    if (NAME_PATTERN.test(slot) && !usedSlots.has(slot)) {
      found.push({ kind: "slotUnused", slot });
    }
  }
  return found;
}
