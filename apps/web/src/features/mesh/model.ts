import type { Mesh, OwnerProfile } from "@mtt/contracts";
import { canWriteMesh } from "@mtt/domain/authz/authz";
import { SourceStatus } from "@mtt/domain/source/status";
import { principalOf } from "../auth/principal.ts";
import { termsStanding } from "@mtt/domain/terms/Terms";
import { TermsStanding } from "@mtt/domain/terms/status";

/** Select value for "no source": the instance's own broker. */
export const DEFAULT_BROKER = "default";

export function meshTitle(mesh: Pick<Mesh, "channel_id" | "label">): string {
  return mesh.label?.trim() || mesh.channel_id;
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
  if (mesh.source_id !== null || mesh.terms_accepted_version === undefined) return null;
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
  if (mesh.source_id === undefined) return { kind: "hidden" };
  if (mesh.source_id !== null) {
    if (context.sourceStatus === SourceStatus.Paused) return { kind: "sourcePaused" };
    if (context.sourceStatus === SourceStatus.Disconnected) return { kind: "sourceDisconnected" };
    if (context.sourceStatus === SourceStatus.Connected) return { kind: "active" };
    return { kind: "sourceUnknown" };
  }
  if (!context.termsEnforced) return { kind: "active" };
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
export function canEditMesh(mesh: Pick<Mesh, "owner_id">, me: OwnerProfile | undefined): boolean {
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
