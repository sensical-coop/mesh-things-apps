import type {
  Algorithm,
  BlueprintVersion,
  DeviceMeasurement,
  PostprocessingBlueprint,
  StepCalibration,
} from "@mtt/contracts";
import { algorithmNamed, calibrationParams } from "@mtt/domain/algorithm/Algorithm";
import { canAttachBlueprint } from "@mtt/domain/authz/authz";
import { orderedSteps } from "@mtt/domain/blueprint/Blueprint";
import { principalOf } from "../auth/principal.ts";
import type { Caller } from "../auth/principal.ts";

/** Channels a slot can be bound to: any of the device's, except what this postprocessing derives itself. */
export function bindableChannels(
  measurements: ReadonlyArray<DeviceMeasurement>,
  postprocessingId?: string,
): Array<DeviceMeasurement> {
  return measurements.filter((row) => !postprocessingId || row.produced_by !== postprocessingId);
}

export function channelLabel(
  row: Pick<DeviceMeasurement, "measurement_type">,
  measurementName: (channel: string, displayName?: string | null) => string,
): string {
  const type = row.measurement_type;
  return `${measurementName(type.channel, type.display_name)} (${type.channel})`;
}

/** The blueprints the caller may attach to a device of a mesh owned by `meshOwnerId`. */
export function attachableBlueprints(
  me: Caller | undefined,
  blueprints: ReadonlyArray<PostprocessingBlueprint>,
  meshOwnerId: string,
): Array<PostprocessingBlueprint> {
  return blueprints.filter((row) =>
    canAttachBlueprint(principalOf(me), { ownerId: row.owner_id, isPublic: row.is_public }, meshOwnerId),
  );
}

/** Steps whose algorithm has per-device calibration parameters. */
export function calibratedSteps(
  version: Pick<BlueprintVersion, "steps">,
  algorithms: ReadonlyArray<Algorithm>,
): Array<{ key: string; algorithm: Algorithm }> {
  return orderedSteps(version.steps).flatMap((step) => {
    const algorithm = algorithmNamed(algorithms, step.function_name);
    return algorithm && calibrationParams(algorithm).length ? [{ key: step.key, algorithm }] : [];
  });
}

/** The calibration readings taken now are processed with, for one step. */
export function calibrationInForce(
  history: ReadonlyArray<StepCalibration>,
  stepKey: string,
): StepCalibration | undefined {
  const now = Date.now();
  return history
    .filter((row) => row.step_key === stepKey && (!row.valid_from || Date.parse(row.valid_from) <= now))
    .sort((a, b) => Date.parse(a.valid_from ?? a.created_at) - Date.parse(b.valid_from ?? b.created_at))
    .at(-1);
}

/** A `datetime-local` value as ISO, or undefined when empty or unreadable. */
export function localInputToIso(value: string): string | undefined {
  if (!value) {
    return undefined;
  }
  const ms = Date.parse(value);
  return Number.isFinite(ms) ? new Date(ms).toISOString() : undefined;
}
