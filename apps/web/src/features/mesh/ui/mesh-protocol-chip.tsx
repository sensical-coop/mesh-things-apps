import type { Mesh } from "@mtt/contracts";
import { ProtocolStatus } from "@mtt/domain/mesh/protocol";
import { Chip } from "@mtt/ui/vendor/boardui/base/badges/chip";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";

export type MeshProtocolChipProps = {
  mesh: Pick<Mesh, "protocol" | "protocol_status">;
};

/** The mesh's Meshtastic version, tinted once that version is on its way out. */
export function MeshProtocolChip({ mesh }: MeshProtocolChipProps): ReactElement | null {
  const { formatMessage } = useIntl();
  if (!mesh.protocol) {
    return null;
  }
  const color =
    mesh.protocol_status === ProtocolStatus.Sunset
      ? "rose"
      : mesh.protocol_status === ProtocolStatus.Deprecated
        ? "orange"
        : "neutral";
  return (
    <Chip variant="caption" color={color} className="rounded-full">
      {formatMessage(
        { id: "feature.mesh.protocolChip.label", defaultMessage: "Meshtastic {version}" },
        { version: mesh.protocol },
      )}
    </Chip>
  );
}
