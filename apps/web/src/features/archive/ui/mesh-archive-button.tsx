import type { DeviceRead, Mesh } from "@mtt/contracts";
import { cx } from "@mtt/ui/utils";
import { Button } from "@mtt/ui/vendor/boardui/base/buttons/button";
import { RiArchiveFill, RiArchiveLine } from "@remixicon/react";
import { useState } from "react";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { meshArchiveState } from "@/features/archive/model";
import { MeshArchiveDialog } from "@/features/archive/ui/mesh-archive-dialog";
import { meshTitle } from "@/features/mesh/model";

export type MeshArchiveButtonProps = {
  mesh: Pick<Mesh, "id" | "label" | "channel_id">;
  /** The mesh's devices; only those whose setting the API sent are switched. */
  devices: ReadonlyArray<DeviceRead>;
};

/**
 * Opens the confirmation to store every device of a mesh, or none. Filled while all are
 * stored, outlined in the accent while only some are.
 */
export function MeshArchiveButton({ mesh, devices }: MeshArchiveButtonProps): ReactElement {
  const { formatMessage } = useIntl();
  const [open, setOpen] = useState(false);
  const state = meshArchiveState(devices);
  const all = state.devices > 0 && state.archived === state.devices;
  const label = formatMessage(
    {
      id: "feature.archive.meshButton.label",
      defaultMessage:
        "{devices,plural,one{S3 storage for {mesh}: {archived} of # device} other{S3 storage for {mesh}: {archived} of # devices}}",
    },
    { mesh: meshTitle(mesh), archived: state.archived, devices: state.devices },
  );
  return (
    <>
      <Button
        type="button"
        size="xs"
        variant="secondary"
        iconOnly
        leadingIcon={all ? RiArchiveFill : RiArchiveLine}
        className={cx(state.archived > 0 && "text-accent-600")}
        aria-label={label}
        title={label}
        onClick={() => setOpen(true)}
      />
      {open ? <MeshArchiveDialog mesh={mesh} devices={devices} open onClose={() => setOpen(false)} /> : null}
    </>
  );
}
