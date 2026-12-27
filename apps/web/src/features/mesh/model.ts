import type { DeviceRead, Mesh, OwnerRead, SourceRead } from "@mtt/contracts";
import { canWriteMesh } from "@mtt/domain/authz/authz";
import { DAY_MS } from "@mtt/domain/shared/duration";
import { isSilent } from "@mtt/domain/shared/silence";
import { SourceStatus } from "@mtt/domain/source/status";
import { TermsStanding } from "@mtt/domain/terms/status";
import { termsStanding } from "@mtt/domain/terms/Terms";
import { defineMessage, defineMessages } from "react-intl";
import type { IntlShape, MessageDescriptor } from "react-intl";
import { principalOf } from "../auth/principal.ts";
import { deviceLastSeen, devicePosition } from "../device/model.ts";
import { sourceTitle } from "../source/model.ts";

/** Select value for "no source": the instance's own broker. */
const DEFAULT_BROKER = "default";

export function sourceSelectValue(sourceId: string | null | undefined): string {
  return sourceId ?? DEFAULT_BROKER;
}

export function sourceIdFromSelect(value: string): string | null {
  return value === DEFAULT_BROKER ? null : value;
}

const sourceMessages = defineMessages({
  default: { id: "feature.mesh.sourceLabel.default", defaultMessage: "Default broker" },
  custom: { id: "feature.mesh.sourceLabel.custom", defaultMessage: "Custom source" },
});

type SourceNames = ReadonlyArray<Pick<SourceRead, "id" | "label" | "server" | "topic">>;

export function defaultBrokerText(formatMessage: IntlShape["formatMessage"]): string {
  return formatMessage(sourceMessages.default);
}

/** The select items for a mesh's source: the default broker, then the caller's sources. */
export function meshSourceItems(
  sources: SourceNames,
  formatMessage: IntlShape["formatMessage"],
): Array<{ label: string; value: string }> {
  return [
    { label: defaultBrokerText(formatMessage), value: DEFAULT_BROKER },
    ...sources.map((source) => ({ label: sourceTitle(source), value: source.id })),
  ];
}

/** Where a mesh's traffic comes from, in words; empty when the API hides its `source_id` (not the caller's mesh). */
export function meshSourceText(
  mesh: Pick<Mesh, "source_id">,
  sources: SourceNames,
  formatMessage: IntlShape["formatMessage"],
): string {
  if (mesh.source_id === undefined) {
    return "";
  }
  if (mesh.source_id === null) {
    return defaultBrokerText(formatMessage);
  }
  const source = sources.find((candidate) => candidate.id === mesh.source_id);
  return source ? sourceTitle(source) : formatMessage(sourceMessages.custom);
}

export function meshTitle(mesh: Pick<Mesh, "channel_id" | "label">): string {
  return mesh.label?.trim() || mesh.channel_id;
}

/** What can be wrong with a mesh's devices, worst first. Also the values of the page's `problem` filter. */
export const MESH_PROBLEMS = ["gatewaysDown", "wentQuiet", "mismatched", "offPreset", "blocked", "longSilent"] as const;
export type MeshProblem = (typeof MESH_PROBLEMS)[number];

/** What on a mesh's fleet wants a look. Silent devices run from the most recently heard. */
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
  longSilent: Array<DeviceRead>;
};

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
    longSilent: silent.filter((device) => !device.is_gateway && now - heardAt(device) > DAY_MS),
  };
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
  switch (meshTermsStanding(mesh, context.currentTermsVersion, context.now)) {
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
  return canWriteMesh(principalOf(me), { ownerId: mesh.owner_id });
}

type MeshStatusKind = Exclude<MeshStatus["kind"], "hidden">;

/**
 * Every status, most urgent first: that order is the Status column's sort. A new kind
 * is a type error here until it has its label and title.
 */
export const MESH_STATUSES: Record<
  MeshStatusKind,
  { tone: "success" | "warning" | "error" | undefined; label: MessageDescriptor; title: MessageDescriptor }
> = {
  scheduledForDeletion: {
    tone: "error",
    label: defineMessage({ id: "feature.mesh.status.scheduledForDeletion", defaultMessage: "Scheduled for deletion" }),
    title: defineMessage({
      id: "feature.mesh.status.scheduledForDeletionTitle",
      defaultMessage:
        "Its terms lapsed, so it stopped storing data, and its readings will be deleted unless the terms are renewed.",
    }),
  },
  sourcePaused: {
    tone: "error",
    label: defineMessage({ id: "feature.mesh.status.sourcePaused", defaultMessage: "Source paused" }),
    title: defineMessage({
      id: "feature.mesh.status.sourcePausedTitle",
      defaultMessage: "Its source's terms lapsed, so nothing is bridged in until the source is renewed.",
    }),
  },
  sourceDisconnected: {
    tone: "warning",
    label: defineMessage({ id: "feature.mesh.status.sourceDisconnected", defaultMessage: "Source disconnected" }),
    title: defineMessage({
      id: "feature.mesh.status.sourceDisconnectedTitle",
      defaultMessage: "Its source's bridge can't reach the remote broker, so no traffic arrives for now.",
    }),
  },
  termsChanged: {
    tone: "warning",
    label: defineMessage({ id: "feature.mesh.status.termsChanged", defaultMessage: "Terms changed" }),
    title: defineMessage({
      id: "feature.mesh.status.termsChangedTitle",
      defaultMessage: "The mesh terms changed since they were accepted. Accept the new version from the mesh page.",
    }),
  },
  renewSoon: {
    tone: "warning",
    label: defineMessage({ id: "feature.mesh.status.renewSoon", defaultMessage: "Renew soon" }),
    title: defineMessage({
      id: "feature.mesh.status.renewSoonTitle",
      defaultMessage: "Its terms lapse on {when}. Renew them from the mesh page to keep storing data.",
    }),
  },
  termsNotAccepted: {
    tone: undefined,
    label: defineMessage({ id: "feature.mesh.status.termsNotAccepted", defaultMessage: "Terms not accepted" }),
    title: defineMessage({
      id: "feature.mesh.status.termsNotAcceptedTitle",
      defaultMessage: "Still storing data. No terms are on record for this mesh; accept them from the mesh page.",
    }),
  },
  sourceUnknown: {
    tone: undefined,
    label: defineMessage({ id: "feature.mesh.status.sourceUnknown", defaultMessage: "Source status unknown" }),
    title: defineMessage({
      id: "feature.mesh.status.sourceUnknownTitle",
      defaultMessage: "The bridge's status couldn't be checked.",
    }),
  },
  active: {
    tone: "success",
    label: defineMessage({ id: "feature.mesh.status.active", defaultMessage: "Active" }),
    title: defineMessage({ id: "feature.mesh.status.activeTitle", defaultMessage: "Storing data from its gateways." }),
  },
};

/** The kinds a caller can see, most urgent first. */
export const MESH_STATUS_KINDS = Object.keys(MESH_STATUSES) as Array<MeshStatusKind>;

export const MESH_STATUS_RANK: Record<MeshStatus["kind"], number> = {
  ...(Object.fromEntries(MESH_STATUS_KINDS.map((kind, rank) => [kind, rank])) as Record<MeshStatusKind, number>),
  hidden: MESH_STATUS_KINDS.length,
};

/** The devices that report a position, as the fleet map plots them. */
export function devicePoints(
  devices: ReadonlyArray<DeviceRead>,
): Array<{ device: DeviceRead; lng: number; lat: number }> {
  return devices.flatMap((device) => {
    const position = devicePosition(device);
    return position ? [{ device, lng: position[0], lat: position[1] }] : [];
  });
}
