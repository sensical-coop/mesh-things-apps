import type { Mesh } from "@mtt/contracts";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { StateLabel } from "@/components/state-label";

export type MeshAccessLabelProps = {
  mesh: Pick<Mesh, "is_public">;
};

/** "Public" for an open mesh; nothing for a private one. */
export function MeshAccessLabel({ mesh }: MeshAccessLabelProps): ReactElement | null {
  const { formatMessage } = useIntl();
  if (!mesh.is_public) {
    return null;
  }
  return <StateLabel>{formatMessage({ id: "feature.mesh.accessBadge.public", defaultMessage: "Public" })}</StateLabel>;
}
