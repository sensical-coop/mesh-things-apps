import type { Mesh } from "@mtt/contracts";
import { Button } from "@mtt/ui/vendor/boardui/base/buttons/button";
import { RiRefreshLine } from "@remixicon/react";
import { useMutation } from "@tanstack/react-query";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { Modal } from "@/components/modal";
import { StatusCopy } from "@/components/status-copy";
import { devicesArchiveState, devicesToSwitch } from "@/features/archive/model";
import type { MeshArchiveState } from "@/features/archive/model";
import { archiveRepository } from "@/features/archive/repository";
import { meshTitle } from "@/features/mesh/model";
import { useMeshDevicesQuery } from "@/features/mesh/queries";
import { dialogActionsClass } from "@/lib/dialog-actions";

export type MeshArchiveDialogProps = {
  mesh: Pick<Mesh, "id" | "label" | "channel_id">;
  state: MeshArchiveState;
  open: boolean;
  onClose: () => void;
};

/**
 * Switches S3 storage on or off for every device of a mesh at once. The API has no
 * mesh-wide setting, so it loads the mesh's devices and saves each one that has to change.
 */
export function MeshArchiveDialog({ mesh, state: listState, open, onClose }: MeshArchiveDialogProps): ReactElement {
  const { formatMessage } = useIntl();
  const devices = useMeshDevicesQuery(mesh.id);
  // The list's counts stand in until the devices load, which are what the actions switch.
  const state = devices.data ? devicesArchiveState(devices.data) : listState;
  const apply = useMutation({
    mutationFn: async (enabled: boolean) => {
      const results = await Promise.allSettled(
        devicesToSwitch(devices.data ?? [], enabled).map((device) =>
          archiveRepository.setDeviceArchive(device.uuid, enabled),
        ),
      );
      return results.filter((result) => result.status === "rejected").length;
    },
    onSuccess: (failed) => {
      if (failed === 0) {
        onClose();
      }
    },
  });
  const busy = apply.isPending || !devices.data;

  return (
    <Modal
      open={open}
      title={formatMessage(
        { id: "feature.archive.meshDialog.title", defaultMessage: "S3 storage for {mesh}" },
        { mesh: meshTitle(mesh) },
      )}
      description={formatMessage(
        {
          id: "feature.archive.meshDialog.description",
          defaultMessage:
            "{devices,plural,one{{archived, number} of # device on this mesh are stored in S3. This changes every one of them at once.} other{{archived, number} of # devices on this mesh are stored in S3. This changes every one of them at once.}}",
        },
        { archived: state.archived, devices: state.devices },
      )}
      onClose={onClose}
    >
      <div className="flex flex-col gap-5">
        <p className="text-caption-1-regular text-text-secondary">
          {formatMessage({
            id: "feature.archive.meshDialog.hint",
            defaultMessage:
              "Stored devices keep their decoded and derived readings from now on. Turning storage off stops storing new ones, but keeps already stored data.",
          })}
        </p>
        {devices.isError && !devices.data ? (
          <div className="flex flex-wrap items-center gap-3">
            <p className="text-body-regular text-text-error-primary" role="alert">
              {formatMessage({
                id: "feature.archive.meshDialog.devicesFailed",
                defaultMessage: "Couldn't load the mesh's devices.",
              })}
            </p>
            <Button
              type="button"
              size="xs"
              variant="secondary"
              leadingIcon={RiRefreshLine}
              onClick={() => void devices.refetch()}
            >
              {formatMessage({ id: "feature.archive.meshDialog.retry", defaultMessage: "Try again" })}
            </Button>
          </div>
        ) : null}
        {apply.data ? (
          <StatusCopy>
            {formatMessage(
              {
                id: "feature.archive.meshDialog.error",
                defaultMessage:
                  "{failed,plural,one{# device was not saved. Try again.} other{# devices were not saved. Try again.}}",
              },
              { failed: apply.data },
            )}
          </StatusCopy>
        ) : null}
        <div className={dialogActionsClass}>
          <Button type="button" variant="secondary" size="small" onClick={onClose}>
            {formatMessage({ id: "feature.archive.settingsDialog.cancel", defaultMessage: "Cancel" })}
          </Button>
          {state.archived > 0 ? (
            <Button
              type="button"
              variant={state.archived < state.devices ? "secondary" : "primary"}
              size="small"
              disabled={busy}
              onClick={() => apply.mutate(false)}
            >
              {formatMessage({ id: "feature.archive.meshDialog.disable", defaultMessage: "Stop storing all" })}
            </Button>
          ) : null}
          {state.archived < state.devices ? (
            <Button type="button" size="small" disabled={busy} onClick={() => apply.mutate(true)}>
              {formatMessage(
                {
                  id: "feature.archive.meshDialog.enable",
                  defaultMessage: "{count,plural,one{Store all # device} other{Store all # devices}}",
                },
                { count: state.devices },
              )}
            </Button>
          ) : null}
        </div>
      </div>
    </Modal>
  );
}
