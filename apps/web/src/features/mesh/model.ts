import type { DeviceRead, Mesh, OwnerRead } from "@mtt/contracts";
import { canWriteMesh } from "@mtt/domain/authz/authz";
import { isSilent } from "@mtt/domain/shared/silence";
import { SourceStatus } from "@mtt/domain/source/status";
import { TermsStanding } from "@mtt/domain/terms/status";
import { termsStanding } from "@mtt/domain/terms/Terms";
import { principalOf } from "../auth/principal.ts";
import { deviceLastSeen } from "../device/model.ts";

/** Select value for "no source": the instance's own broker. */
export const DEFAULT_BROKER = "default";

export function meshTitle(mesh: Pick<Mesh, "channel_id" | "label">): string {
  return mesh.label?.trim() || mesh.channel_id;
}

/** What on a mesh's fleet wants a look, worst first. Lists run from the most recently heard. */
export type MeshAttention = {
  /** Allowed gateways past their publish interval: whatever only they hear goes missing. */
  gatewaysDown: Array<DeviceRead>;
  /** Allowed nodes heard within the last day that have gone silent since. */
  wentQuiet: Array<DeviceRead>;
  /** Devices speaking another protocol than the mesh's: some readings are lost or misread. */
  mismatched: Array<DeviceRead>;
  /** Devices on another modem preset than most of the mesh: they can't hear the rest. */
  offPreset: Array<DeviceRead>;
  /** The preset most of the mesh is on, or null without a clear majority. */
  usualPreset: string | null;
  /** Devices the owner rejected: their packets are dropped. */
  blocked: Array<DeviceRead>;
  /** Allowed nodes silent for over a day or never heard: on a public mesh, mostly nodes passing through. */
  longSilent: number;
};

const DAY_MS = 86_400_000;

export function meshAttention(devices: Array<DeviceRead>, now: number): MeshAttention {
  const presets = new Map<string, number>();
  for (const { modem_preset: preset } of devices) {
    if (preset) {
      presets.set(preset, (presets.get(preset) ?? 0) + 1);
    }
  }
  const ranked = [...presets].sort((a, b) => b[1] - a[1]);
  // A tie has no majority to stray from.
  const usualPreset = ranked[0] && ranked[0][1] !== ranked[1]?.[1] ? ranked[0][0] : null;
  const heardAt = (device: DeviceRead) => Date.parse(deviceLastSeen(device) ?? "") || 0;
  const silent = devices
    .filter((device) => device.is_allowed && isSilent(deviceLastSeen(device), device.publish_interval_seconds, now))
    .sort((a, b) => heardAt(b) - heardAt(a));
  const wentQuiet = silent.filter((device) => !device.is_gateway && now - heardAt(device) <= DAY_MS);
  const gatewaysDown = silent.filter((device) => device.is_gateway);
  return {
    gatewaysDown,
    wentQuiet,
    mismatched: devices.filter((device) => device.protocol_mismatch),
    offPreset: usualPreset
      ? devices.filter((device) => device.modem_preset && device.modem_preset !== usualPreset)
      : [],
    usualPreset,
    blocked: devices.filter((device) => !device.is_allowed),
    longSilent: silent.length - gatewaysDown.length - wentQuiet.length,
  };
}

/** Where a mesh goes on the console's home: 0 with a gateway down, 1 with another problem, 2 with none. */
export function attentionRank({ gatewaysDown, wentQuiet, mismatched, offPreset }: MeshAttention): 0 | 1 | 2 {
  if (gatewaysDown.length) {
    return 0;
  }
  return wentQuiet.length || mismatched.length || offPreset.length ? 1 : 2;
}

/** How many devices report each value of `field`, and how many report one at all. */
export function deviceShares(
  devices: Array<DeviceRead>,
  field: "hardware_type" | "firmware_version" | "modem_preset",
): { slices: Array<{ name: string; value: number }>; total: number } {
  const counts = new Map<string, number>();
  for (const device of devices) {
    const value = device[field];
    if (value) {
      counts.set(value, (counts.get(value) ?? 0) + 1);
    }
  }
  const slices = [...counts].map(([name, value]) => ({ name, value }));
  return { slices, total: slices.reduce((sum, slice) => sum + slice.value, 0) };
}

/**
 * Where a mesh stands with its mesh terms, or null when they don't apply: the mesh
 * is on a source (its source terms apply), or the API hides the fields (not the
 * caller's mesh).
 */
export function meshTermsStanding(
  mesh: Pick<Mesh, "source_id" | "terms_accepted_version" | "terms_expires_at" | "paused_at">,
  currentVersion: string | undefined,
  now: Date,
): TermsStanding | null {
  if (mesh.source_id !== null || mesh.terms_accepted_version === undefined) {
    return null;
  }
  return termsStanding({
    acceptedVersion: mesh.terms_accepted_version,
    expiresAt: mesh.terms_expires_at ?? null,
    pausedAt: mesh.paused_at ?? null,
    currentVersion,
    now,
  });
}

/**
 * What the Status column says about a mesh, most urgent first:
 * - `scheduledForDeletion`: its terms lapsed, so it stopped storing data and its readings
 *   will be deleted unless renewed;
 * - `sourcePaused` / `sourceDisconnected` / `sourceUnknown`: on a source, the source's state;
 * - `termsChanged` / `renewSoon`: terms to accept again, still storing data;
 * - `termsNotAccepted`: no acceptance on record; still stores data and never lapses;
 * - `active`;
 * - `hidden`: someone else's mesh, whose state the API doesn't show.
 */
export type MeshStatus =
  | { kind: "hidden" }
  | { kind: "active" }
  | { kind: "renewSoon"; expiresAt: string }
  | { kind: "termsChanged" }
  | { kind: "termsNotAccepted" }
  | { kind: "scheduledForDeletion"; since: string | null }
  | { kind: "sourcePaused" }
  | { kind: "sourceDisconnected" }
  | { kind: "sourceUnknown" };

export function meshStatus(
  mesh: Pick<Mesh, "source_id" | "terms_accepted_version" | "terms_expires_at" | "paused_at">,
  context: {
    /** False on an instance that asks for no terms (lite): nothing lapses there. */
    termsEnforced: boolean;
    currentTermsVersion: string | undefined;
    /** The bridge status of the mesh's source, when the caller can see it. */
    sourceStatus: string | undefined;
    now: Date;
  },
): MeshStatus {
  if (mesh.source_id === undefined) {
    return { kind: "hidden" };
  }
  if (mesh.source_id !== null) {
    if (context.sourceStatus === SourceStatus.Paused) {
      return { kind: "sourcePaused" };
    }
    if (context.sourceStatus === SourceStatus.Disconnected) {
      return { kind: "sourceDisconnected" };
    }
    if (context.sourceStatus === SourceStatus.Connected) {
      return { kind: "active" };
    }
    return { kind: "sourceUnknown" };
  }
  if (!context.termsEnforced) {
    return { kind: "active" };
  }
  const standing = meshTermsStanding(mesh, context.currentTermsVersion, context.now);
  switch (standing) {
    case TermsStanding.Lapsed:
      return { kind: "scheduledForDeletion", since: mesh.paused_at ?? mesh.terms_expires_at ?? null };
    case TermsStanding.Outdated:
      return { kind: "termsChanged" };
    case TermsStanding.Expiring:
      return { kind: "renewSoon", expiresAt: mesh.terms_expires_at ?? "" };
    case TermsStanding.None:
      return { kind: "termsNotAccepted" };
    default:
      return { kind: "active" };
  }
}

/** Whether the caller may change the mesh; unknown while `me` loads, so write affordances stay hidden. */
export function canEditMesh(mesh: Pick<Mesh, "owner_id">, me: OwnerRead | undefined): boolean {
  return me !== undefined && canWriteMesh(principalOf(me), { ownerId: mesh.owner_id });
}

/** For sorting the Status column: most urgent first. */
export const MESH_STATUS_RANK: Record<MeshStatus["kind"], number> = {
  scheduledForDeletion: 0,
  sourcePaused: 1,
  sourceDisconnected: 2,
  termsChanged: 3,
  renewSoon: 4,
  termsNotAccepted: 5,
  sourceUnknown: 6,
  active: 7,
  hidden: 8,
};
