import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { StatusCopy } from "@/components/status-copy";

export function MeshNoDevices({ canEdit }: { canEdit: boolean }): ReactElement {
  const { formatMessage } = useIntl();
  return (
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
  );
}
