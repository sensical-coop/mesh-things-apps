import type { Mesh } from "@mtt/contracts";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";

export type MeshAccessLabelProps = {
  mesh: Pick<Mesh, "is_public">;
};

/** "Public" for an open mesh; nothing for a private one. */
export function MeshAccessLabel({ mesh }: MeshAccessLabelProps): ReactElement | null {
  const { formatMessage } = useIntl();
  if (!mesh.is_public) {
    return null;
  }
  return (
    <span className="shrink-0 text-text-secondary">
      {formatMessage({ id: "feature.mesh.accessBadge.public", defaultMessage: "Public" })}
    </span>
  );
}
