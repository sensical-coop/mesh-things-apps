import type { Mesh } from "@mtt/contracts";
import { DataDeletionStatus } from "@mtt/domain/data-deletion/status";
import type { LoadErrorProps } from "@/components/load-error";
import { useMe } from "@/features/auth/use-me";
import { CONSOLE_PAGES } from "@/features/console/pages";
import { useDataDeletionsQuery } from "@/features/data-deletion/queries";
import { useExportsQuery } from "@/features/export/queries";
import { useMeshesQuery, useOwnDevicesQuery } from "@/features/mesh/queries";
import { useSourcesQuery } from "@/features/source/queries";
import { useTermsEnforced } from "@/features/terms/use-terms-enforced";
import { REFRESH_MS, SLOW_REFRESH_MS } from "@/lib/refresh";
import { attentionIssues } from "./model";
import type { Fleet, Issue } from "./model";

type Attention = {
  own: Array<Mesh>;
  fleets: Array<Fleet>;
  issues: Array<Issue>;
  /** Something is still loading for the first time. */
  pending: boolean;
  meshes: ReturnType<typeof useMeshesQuery>;
  /** Failed until they load for once, so asking again doesn't read as all being well. */
  devices: LoadErrorProps["query"];
  sources: ReturnType<typeof useSourcesQuery>;
  deletions: ReturnType<typeof useDataDeletionsQuery>;
  exports: ReturnType<typeof useExportsQuery>;
};

/**
 * What wants the caller's attention, for the home and the header's bell, which share the requests. `refreshFast`
 * keeps it current; the bell is on every page and otherwise asks seldom.
 */
export function useAttention(refreshFast: boolean): Attention {
  const { me } = useMe();
  const seesSources = CONSOLE_PAGES.sources.allow(me);
  const seesDeletions = CONSOLE_PAGES.dataDeletions.allow(me);
  const meshes = useMeshesQuery();
  const own = me ? (meshes.data ?? []).filter((mesh) => mesh.owner_id === me.id) : [];
  const devices = useOwnDevicesQuery(own.length > 0, refreshFast);
  const sources = useSourcesQuery(seesSources, refreshFast ? REFRESH_MS : SLOW_REFRESH_MS);
  const deletions = useDataDeletionsQuery({ status: DataDeletionStatus.Pending }, seesDeletions);
  const exports = useExportsQuery();
  const termsEnforced = useTermsEnforced() === true;
  // All at once, so a slow request doesn't reorder the page under the reader. One that failed is not waited for again.
  const pending =
    !me ||
    [
      meshes,
      exports,
      ...(own.length ? [devices] : []),
      ...(seesSources ? [sources] : []),
      ...(seesDeletions ? [deletions] : []),
    ].some((query) => query.isPending && query.errorUpdateCount === 0);
  const fleets = own.map((mesh) => ({
    mesh,
    devices: devices.data?.devices.filter((device) => device.mesh_id === mesh.id),
    now: devices.dataUpdatedAt,
  }));
  const issues = attentionIssues({
    fleets,
    meshes: meshes.data ?? [],
    sources: (sources.data ?? []).filter((source) => source.created_by_id === me?.id),
    deletions: deletions.data ?? [],
    exports: exports.data ?? [],
    termsEnforced,
    now: Date.now(),
  });
  return {
    own,
    fleets,
    issues,
    pending,
    meshes,
    devices: {
      data: devices.data,
      isError: own.length > 0 && !devices.data && devices.errorUpdateCount > 0,
      refetch: devices.refetch,
    },
    sources,
    deletions,
    exports,
  };
}
