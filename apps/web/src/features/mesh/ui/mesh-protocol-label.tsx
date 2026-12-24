import type { Mesh } from "@mtt/contracts";
import { ProtocolStatus } from "@mtt/domain/mesh/protocol";
import { Chip } from "@mtt/ui/vendor/boardui/base/badges/chip";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";

export type MeshProtocolLabelProps = {
  mesh: Pick<Mesh, "protocol" | "protocol_status">;
};

/** The mesh's Meshtastic version, a chip only once that version is on its way out. */
export function MeshProtocolLabel({ mesh }: MeshProtocolLabelProps): ReactElement | null {
  const { formatMessage } = useIntl();
  if (!mesh.protocol) {
    return null;
  }
  const label = formatMessage(
    { id: "feature.mesh.protocolChip.label", defaultMessage: "Meshtastic {version}" },
    { version: mesh.protocol },
  );
  const sunset = mesh.protocol_status === ProtocolStatus.Sunset;
  if (!sunset && mesh.protocol_status !== ProtocolStatus.Deprecated) {
    return <span>{label}</span>;
  }
  return (
    <Chip variant="caption" color={sunset ? "rose" : "orange"} className="rounded-full">
      {label}
    </Chip>
  );
}
