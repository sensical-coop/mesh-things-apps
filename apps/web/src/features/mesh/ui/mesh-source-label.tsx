import type { Mesh, SourceRead } from "@mtt/contracts";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { meshSourceText } from "@/features/mesh/model";

export type MeshSourceLabelProps = {
  mesh: Pick<Mesh, "source_id">;
  /** The caller's own sources, to name the one the mesh uses. */
  sources: ReadonlyArray<Pick<SourceRead, "id" | "label" | "server" | "topic">>;
};

/**
 * "Default broker", or the source's name on a bridged mesh. The API sends
 * `source_id` only to the mesh's owner, so anyone else sees a dash.
 */
export function MeshSourceLabel({ mesh, sources }: MeshSourceLabelProps): ReactElement {
  const { formatMessage } = useIntl();
  const text = meshSourceText(mesh, sources, formatMessage);
  return text === "" ? (
    <span className="text-text-tertiary">—</span>
  ) : (
    <span className="text-text-secondary">{text}</span>
  );
}
