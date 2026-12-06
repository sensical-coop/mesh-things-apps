// The registry's naming rules for slots, step keys and derived fields (api/registry/postprocessing.py).
export const NAME_PATTERN = /^[a-z][a-z0-9_]*$/;
export const PREFIX_PATTERN = /^[a-z0-9_]*$/;

const SLOT_PREFIX = "slot:";
export const STEP_PREFIX = "step:";
/** Every postprocessing output is stored under the flat `derived` measurement: `derived.<field>`. */
export const DERIVED_PREFIX = "derived.";

export type StepRef = { kind: "slot"; slot: string } | { kind: "step"; key: string; output: string };

/** `slot:<slot>` or `step:<key>.<output>`; null for anything else. */
export function parseRef(ref: string): StepRef | null {
  if (ref.startsWith(SLOT_PREFIX)) {
    return { kind: "slot", slot: ref.slice(SLOT_PREFIX.length) };
  }
  if (!ref.startsWith(STEP_PREFIX)) {
    return null;
  }
  const [key, output] = ref.slice(STEP_PREFIX.length).split(".");
  return key && output ? { kind: "step", key, output } : null;
}

export function slotRef(slot: string): string {
  return `${SLOT_PREFIX}${slot}`;
}

export function stepRef(key: string, output: string): string {
  return `${STEP_PREFIX}${key}.${output}`;
}
