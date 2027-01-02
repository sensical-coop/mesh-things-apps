import { Button } from "@mtt/ui/vendor/boardui/base/buttons/button";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { StatusCopy } from "@/components/status-copy";

export function MeshNoDevices({
  canEdit,
  onConnect,
}: {
  canEdit: boolean;
  /** Absent when the mesh's gateways don't use our broker. */
  onConnect: (() => void) | undefined;
}): ReactElement {
  const { formatMessage } = useIntl();
  return (
    <div className="flex flex-col items-start gap-3">
      <StatusCopy>
        {canEdit
          ? formatMessage({
              id: "page.meshes.detail.devices.registerHint",
              defaultMessage: "Register a node or gateway to start receiving data.",
            })
          : formatMessage({
              id: "page.meshes.detail.devices.empty",
              defaultMessage: "There are no devices on this mesh yet.",
            })}
      </StatusCopy>
      {onConnect ? (
        <Button type="button" size="xs" onClick={onConnect}>
          {formatMessage({ id: "feature.mesh.connectGateway.title", defaultMessage: "Connect gateway" })}
        </Button>
      ) : null}
    </div>
  );
}
