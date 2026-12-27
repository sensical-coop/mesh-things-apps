import type { DataDeletion, DeviceRead, Export, Mesh, SourceRead } from "@mtt/contracts";
import { ExportStatus } from "@mtt/domain/export/status";
import { HOUR_MS } from "@mtt/domain/shared/duration";
import { SourceStatus } from "@mtt/domain/source/status";
import { isDeletionOverdue } from "@/features/data-deletion/model";
import { deviceLastSeen, deviceState } from "@/features/device/model";
import { meshAttention, meshStatus, meshTitle } from "@/features/mesh/model";
import { sourceTitle } from "@/features/source/model";

type Subject = {
  id: string;
  /** The mesh or source it is about, by name. */
  where: string;
  /** Since when, or for a deletion when it is due. Null where the API doesn't say. */
  at: string | null;
};

type MeshIssueKind =
  | "noneLive"
  | "gatewaysDown"
  | "wentQuiet"
  | "mismatched"
  | "offPreset"
  | "blocked"
  | "scheduledForDeletion";

type IssueBody =
  | (Subject & { kind: MeshIssueKind; meshId: string; devices: Array<DeviceRead> })
  | (Subject & { kind: "sourceDisconnected" | "sourcePaused" | "deletionSoon" | "deletionOverdue" })
  | (Subject & { kind: "exportFailed"; meshId: string; format: Export["format"] });

export type IssueKind = IssueBody["kind"];
export type Severity = 0 | 1 | 2;
export type Issue = IssueBody & { severity: Severity };

/** 0 is losing readings now, 1 wants a look soon, 2 is only worth knowing. */
const SEVERITY: Record<IssueKind, Severity> = {
  noneLive: 0,
  gatewaysDown: 0,
  sourceDisconnected: 0,
  sourcePaused: 0,
  scheduledForDeletion: 0,
  deletionOverdue: 0,
  deletionSoon: 1,
  wentQuiet: 1,
  mismatched: 1,
  offPreset: 1,
  exportFailed: 1,
  blocked: 2,
};

export function isUrgent(issue: Issue): boolean {
  return issue.severity < 2;
}

export type MeshIssue = Extract<Issue, { devices: unknown }>;

/** Whether it is about how a mesh of the caller's is doing. A download can fail on anyone's, and says nothing of the mesh. */
export function isMeshIssue(issue: Issue): issue is MeshIssue {
  return "devices" in issue;
}

/** `devices` is undefined where they didn't load; `now` is when they last did. */
export type Fleet = { mesh: Mesh; devices: Array<DeviceRead> | undefined; now: number };

const SOON_MS = 48 * HOUR_MS;
/** The API lists a failed export for 30 days, long past being news. */
const EXPORT_NEWS_MS = 7 * 24 * HOUR_MS;

function fleetIssues({ mesh, devices, now }: Fleet): Array<IssueBody> {
  const issue = (kind: MeshIssueKind, on: Array<DeviceRead>, at: string | null = null) => ({
    id: `${kind}-${mesh.id}`,
    kind,
    where: meshTitle(mesh),
    meshId: mesh.id,
    devices: on,
    at,
  });
  if (!devices) {
    return [];
  }
  const { gatewaysDown, wentQuiet, mismatched, offPreset, blocked } = meshAttention(devices, now);
  const allowed = devices
    .filter((device) => deviceState(device, now) !== "blocked")
    .sort((a, b) => (deviceLastSeen(b) ?? "").localeCompare(deviceLastSeen(a) ?? ""));
  const dead = allowed.length > 0 && allowed.every((device) => deviceState(device, now) === "silent");
  // Each list runs from the most recently heard, so its first device dates the issue.
  const silent = (kind: MeshIssueKind, on: Array<DeviceRead>) => issue(kind, on, on[0] ? deviceLastSeen(on[0]) : null);
  return [
    ...(dead ? [silent("noneLive", allowed)] : [silent("gatewaysDown", gatewaysDown), silent("wentQuiet", wentQuiet)]),
    issue("mismatched", mismatched),
    issue("offPreset", offPreset),
    issue("blocked", blocked),
  ].filter((row) => row.devices.length);
}

/** Everything that wants the caller's attention, the worst first and then the closest to now. */
export function attentionIssues({
  fleets,
  meshes,
  sources,
  deletions,
  exports,
  termsEnforced,
  now,
}: {
  /** The caller's own meshes. */
  fleets: Array<Fleet>;
  /** Every mesh the caller can see, to name the ones in `deletions`. */
  meshes: Array<Mesh>;
  /** The caller's own sources. */
  sources: Array<SourceRead>;
  deletions: Array<DataDeletion>;
  exports: Array<Export>;
  /** False where the instance asks for no terms, so nothing lapses. */
  termsEnforced: boolean;
  now: number;
}): Array<Issue> {
  const nameOf = (meshId: string) => {
    const mesh = meshes.find((candidate) => candidate.id === meshId);
    return mesh ? meshTitle(mesh) : meshId;
  };
  const due = deletions.filter((row) => Date.parse(row.delete_after) - now < SOON_MS);
  const newestExports = new Map<string, Export>();
  for (const row of exports) {
    const key = `${row.mesh_id} ${row.format}`;
    const newest = newestExports.get(key);
    if (!newest || newest.created_at < row.created_at) {
      newestExports.set(key, row);
    }
  }
  const rows: Array<IssueBody> = [
    ...fleets.flatMap(fleetIssues),
    ...fleets.flatMap(({ mesh }) => {
      const status = meshStatus(mesh, {
        termsEnforced,
        currentTermsVersion: undefined,
        sourceStatus: undefined,
        now: new Date(now),
      });
      return status.kind === "scheduledForDeletion" && !due.some((row) => row.mesh_id === mesh.id)
        ? [
            {
              id: `scheduledForDeletion-${mesh.id}`,
              kind: "scheduledForDeletion" as const,
              where: meshTitle(mesh),
              meshId: mesh.id,
              devices: [],
              at: status.since,
            },
          ]
        : [];
    }),
    ...sources
      .filter(({ status }) => status === SourceStatus.Disconnected || status === SourceStatus.Paused)
      .map((source) => ({
        id: `source-${source.id}`,
        kind: source.status === SourceStatus.Paused ? ("sourcePaused" as const) : ("sourceDisconnected" as const),
        where: sourceTitle(source),
        // The API doesn't say when a bridge lost its broker.
        at: source.paused_at,
      })),
    ...due.map((row) => ({
      id: `deletion-${row.id}`,
      kind: isDeletionOverdue(row, now) ? ("deletionOverdue" as const) : ("deletionSoon" as const),
      where: nameOf(row.mesh_id),
      at: row.delete_after,
    })),
    // Asking again for a failed download settles it.
    ...[...newestExports.values()]
      .filter((row) => row.status === ExportStatus.Failed && now - Date.parse(row.created_at) < EXPORT_NEWS_MS)
      .map((row) => ({
        id: `export-${row.id}`,
        kind: "exportFailed" as const,
        where: nameOf(row.mesh_id),
        meshId: row.mesh_id,
        format: row.format,
        at: row.finished_at ?? row.created_at,
      })),
  ];
  const distance = (at: string | null) => (at ? Math.abs(Date.parse(at) - now) : Number.MAX_SAFE_INTEGER);
  return rows
    .map((row) => ({ ...row, severity: SEVERITY[row.kind] }))
    .sort((a, b) => a.severity - b.severity || distance(a.at) - distance(b.at));
}
