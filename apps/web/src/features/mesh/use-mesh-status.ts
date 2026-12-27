import type { Mesh } from "@mtt/contracts";
import { useCallback, useMemo } from "react";
import { useMe } from "@/features/auth/use-me";
import { useSourcesQuery } from "@/features/source/queries";
import { useMeshTermsQuery } from "@/features/terms/queries";
import { useTermsEnforced } from "@/features/terms/use-terms-enforced";
import { meshStatus } from "./model";
import type { MeshStatus } from "./model";

/** What a mesh's status chip says. Terms count once confirmed, so a lite instance never flashes terms states. */
export function useMeshStatus(): (mesh: Mesh) => MeshStatus | null {
  const { isOperator } = useMe();
  const sources = useSourcesQuery(isOperator);
  const termsEnforced = useTermsEnforced() === true;
  const currentTermsVersion = useMeshTermsQuery(termsEnforced).data?.version;
  const sourceStatusById = useMemo(
    () => new Map((sources.data ?? []).map((source) => [source.id, source.status])),
    [sources.data],
  );
  return useCallback(
    (mesh) =>
      meshStatus(mesh, {
        termsEnforced,
        currentTermsVersion,
        sourceStatus: mesh.source_id ? sourceStatusById.get(mesh.source_id) : undefined,
        now: new Date(),
      }),
    [termsEnforced, currentTermsVersion, sourceStatusById],
  );
}
