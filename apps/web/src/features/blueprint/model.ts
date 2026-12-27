import type { Algorithm, BlueprintVersion, PostprocessingBlueprint, PostprocessingStep } from "@mtt/contracts";
import { canWriteBlueprint } from "@mtt/domain/authz/authz";
import { versionOutputFields as outputFieldsOf } from "@mtt/domain/blueprint/Blueprint";
import { slotRef, stepRef } from "@mtt/domain/blueprint/refs";
import { versionProblems } from "@mtt/domain/blueprint/validateVersion";
import type { VersionProblem } from "@mtt/domain/blueprint/validateVersion";
import type { IntlShape } from "react-intl";
import { readApiError } from "../../lib/api-errors.ts";
import type { Caller } from "../auth/principal.ts";
import { principalOf } from "../auth/principal.ts";

/** Whether the caller may edit a blueprint and add versions to it. */
export function canEditBlueprint(
  me: Caller | undefined,
  blueprint: Pick<PostprocessingBlueprint, "owner_id" | "is_public">,
): boolean {
  return canWriteBlueprint(principalOf(me), { ownerId: blueprint.owner_id, isPublic: blueprint.is_public });
}

export function orderedSteps<S extends { order: number }>(steps: ReadonlyArray<S>): Array<S> {
  return [...steps].sort((a, b) => a.order - b.order);
}

export function newestFirst<V extends { number: number }>(versions: ReadonlyArray<V>): Array<V> {
  return [...versions].sort((a, b) => b.number - a.number);
}

/** The fields of a blueprint's own form: name, description and visibility. */
export function blueprintMeta(form: FormData): { name: string; description: string | null; is_public: boolean } {
  return {
    name: String(form.get("name") ?? "").trim(),
    description: String(form.get("description") ?? "").trim() || null,
    is_public: form.get("is_public") === "on",
  };
}

/** Why a save refused the name: the owner already has one so named, or the API's own message. */
export function nameFieldError(error: unknown, formatMessage: IntlShape["formatMessage"]): string | undefined {
  const { status, fields } = readApiError(error);
  return status === 409
    ? formatMessage({
        id: "feature.blueprint.dialog.nameTaken",
        defaultMessage: "You already have a blueprint with this name.",
      })
    : fields.name;
}

/** A step's `inputs` / `outputs`: `{ name: string }`, which the schema leaves untyped. */
export function stringMap(value: unknown): Record<string, string> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return {};
  }
  return Object.fromEntries(
    Object.entries(value).filter((entry): entry is [string, string] => typeof entry[1] === "string"),
  );
}

/** A step's `params` or a calibration's. */
export function valueMap(value: unknown): Record<string, unknown> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return {};
  }
  return { ...value };
}

/** The derived fields a version writes, in step order. */
export function versionOutputFields(version: Pick<BlueprintVersion, "steps">): Array<string> {
  return outputFieldsOf({
    steps: version.steps.map((step) => ({ order: step.order, outputs: stringMap(step.outputs) })),
  });
}

/** One slot of a version being edited. `id` only keys the row in the form. */
export type SlotDraft = { id: string; slot: string; defaultChannel: string };

/** One step being edited. Params hold the text typed; see `parseParam`. */
export type StepDraft = {
  id: string;
  key: string;
  functionName: string;
  inputs: Record<string, string>;
  params: Record<string, string>;
  outputs: Record<string, string>;
};

export type BlueprintDraft = { slots: Array<SlotDraft>; steps: Array<StepDraft>; notes: string };

let draftIds = 0;
export function draftId(): string {
  draftIds += 1;
  return `draft-${draftIds}`;
}

export function emptyDraft(): BlueprintDraft {
  return { slots: [], steps: [], notes: "" };
}

/** A version as an editable draft, to start the next one from. */
export function draftFromVersion(version: Pick<BlueprintVersion, "inputs" | "steps">): BlueprintDraft {
  return {
    slots: version.inputs.map((input) => ({
      id: draftId(),
      slot: input.slot,
      defaultChannel: input.default_channel ?? "",
    })),
    steps: orderedSteps(version.steps).map((step) => ({
      id: draftId(),
      key: step.key,
      functionName: step.function_name,
      inputs: stringMap(step.inputs),
      params: Object.fromEntries(
        Object.entries(valueMap(step.params)).map(([name, value]) => [name, formatParam(value)]),
      ),
      outputs: stringMap(step.outputs),
    })),
    notes: "",
  };
}

/** A new step for an algorithm: inputs read slots of the same name, outputs keep the algorithm's names. */
export function stepForAlgorithm(algorithm: Algorithm, takenKeys: ReadonlyArray<string>): StepDraft {
  const taken = new Set(takenKeys);
  let key = algorithm.name;
  for (let n = 2; taken.has(key); n += 1) {
    key = `${algorithm.name}_${n}`;
  }
  return {
    id: draftId(),
    key,
    functionName: algorithm.name,
    inputs: Object.fromEntries(algorithm.inputs.map((input) => [input, slotRef(input)])),
    params: {},
    outputs: Object.fromEntries(algorithm.outputs.map((output) => [output, output])),
  };
}

/** What a step input can read: a declared slot, or an output of an earlier step. */
export function refChoices(
  draft: BlueprintDraft,
  stepIndex: number,
): Array<{ value: string; slot?: string; step?: string; output?: string }> {
  const slots = draft.slots.filter((slot) => slot.slot).map((slot) => ({ value: slotRef(slot.slot), slot: slot.slot }));
  const earlier = draft.steps.slice(0, stepIndex).flatMap((step) =>
    Object.entries(step.outputs)
      .filter(([, field]) => field)
      .map(([output]) => ({ value: stepRef(step.key, output), step: step.key, output })),
  );
  return [...slots, ...earlier];
}

export function formatParam(value: unknown): string {
  return typeof value === "string" ? value : JSON.stringify(value);
}

/** Typed param text as a value: JSON when it parses (numbers, lists), otherwise the text itself. */
export function parseParam(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

/** Only params that were typed; blank ones fall back to the algorithm default. */
function paramValues(params: Record<string, string>): Record<string, unknown> {
  return Object.fromEntries(
    Object.entries(params)
      .filter(([, text]) => text.trim() !== "")
      .map(([name, text]) => [name, parseParam(text.trim())]),
  );
}

export function versionBody(draft: BlueprintDraft): {
  inputs: Array<{ slot: string; default_channel: string | null }>;
  steps: Array<PostprocessingStep>;
  notes: string | null;
} {
  return {
    inputs: draft.slots.map((slot) => ({
      slot: slot.slot.trim(),
      default_channel: slot.defaultChannel.trim() || null,
    })),
    steps: draft.steps.map((step, order) => ({
      key: step.key.trim(),
      order,
      function_name: step.functionName,
      inputs: step.inputs,
      params: paramValues(step.params),
      outputs: Object.fromEntries(
        Object.entries(step.outputs)
          .filter(([, field]) => field.trim() !== "")
          .map(([name, field]) => [name, field.trim()]),
      ),
    })),
    notes: draft.notes.trim() || null,
  };
}

/** What the registry would refuse, found before sending: the version the draft would send, against the domain rules. */
export function draftProblems(draft: BlueprintDraft, algorithms: ReadonlyArray<Algorithm>): Array<VersionProblem> {
  const { inputs, steps } = versionBody(draft);
  return versionProblems(
    inputs,
    steps.map((step) => ({
      key: step.key,
      order: step.order,
      functionName: step.function_name,
      inputs: stringMap(step.inputs),
      params: valueMap(step.params),
      outputs: stringMap(step.outputs),
    })),
    algorithms,
  );
}
