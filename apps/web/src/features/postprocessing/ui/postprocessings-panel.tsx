import type { DeviceMeasurement, DevicePostprocessing } from "@mtt/contracts";
import { canAttachBlueprint } from "@mtt/domain/authz/authz";
import { Button } from "@mtt/ui/vendor/boardui/base/buttons/button";
import { RiAddLine } from "@remixicon/react";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { PanelFrame } from "@/components/panel-frame";
import { SkeletonRows } from "@/components/skeleton-rows";
import { StatusCopy } from "@/components/status-copy";
import { principalOf } from "@/features/auth/principal";
import { useMe } from "@/features/auth/use-me";
import { blueprintRepository } from "@/features/blueprint/repository";
import { postprocessingRepository } from "@/features/postprocessing/repository";
import { BackfillDialog } from "@/features/postprocessing/ui/backfill-dialog";
import { CalibrationDialog } from "@/features/postprocessing/ui/calibration-dialog";
import { DetachPostprocessingDialog } from "@/features/postprocessing/ui/detach-postprocessing-dialog";
import { PostprocessingDialog } from "@/features/postprocessing/ui/postprocessing-dialog";
import { PostprocessingItem } from "@/features/postprocessing/ui/postprocessing-item";

export type PostprocessingsPanelProps = {
  deviceUuid: string;
  meshOwnerId: string;
  measurements: ReadonlyArray<DeviceMeasurement>;
  canEdit: boolean;
};

type Open =
  | { kind: "attach" }
  | { kind: "wire" | "calibrate" | "backfill" | "detach"; postprocessing: DevicePostprocessing }
  | null;

/** The blueprints attached to a device. */
export function PostprocessingsPanel({
  deviceUuid,
  meshOwnerId,
  measurements,
  canEdit,
}: PostprocessingsPanelProps): ReactElement | null {
  const { formatMessage } = useIntl();
  const { me } = useMe();
  const attached = useQuery(postprocessingRepository.list(deviceUuid));
  const blueprints = useQuery(blueprintRepository.list());
  const algorithms = useQuery(blueprintRepository.algorithms());
  const [open, setOpen] = useState<Open>(null);
  const latestById = new Map((blueprints.data ?? []).map((row) => [row.id, row.latest_version.number]));
  const attachable = (blueprints.data ?? []).filter(
    (row) => me && canAttachBlueprint(principalOf(me), { ownerId: row.owner_id, isPublic: row.is_public }, meshOwnerId),
  );
  const calibrating = open?.kind === "calibrate" ? open.postprocessing : null;
  const calibratingVersion = useQuery({
    ...blueprintRepository.version(calibrating?.blueprint_id ?? "", calibrating?.blueprint_version ?? 0),
    enabled: calibrating !== null,
  });
  const rows = attached.data ?? [];
  // A viewer of a public mesh sees what runs, but only an editor can add to an empty list.
  if (!canEdit && attached.data && rows.length === 0) {
    return null;
  }

  return (
    <>
      <PanelFrame
        title={formatMessage({ id: "feature.postprocessing.panel.title", defaultMessage: "Postprocessing" })}
        description={formatMessage({
          id: "feature.postprocessing.panel.description",
          defaultMessage:
            "Blueprints that derive new channels from this device's readings. Raw readings remain unchanged.",
        })}
        action={
          canEdit ? (
            <Button
              type="button"
              size="xs"
              variant="secondary"
              leadingIcon={RiAddLine}
              onClick={() => setOpen({ kind: "attach" })}
            >
              {formatMessage({ id: "feature.postprocessing.panel.attach", defaultMessage: "Attach blueprint" })}
            </Button>
          ) : undefined
        }
      >
        {attached.isPending ? <SkeletonRows /> : null}
        {attached.error ? (
          <StatusCopy>
            {formatMessage({
              id: "feature.postprocessing.panel.error",
              defaultMessage: "Postprocessing didn't load. Try again in a moment.",
            })}
          </StatusCopy>
        ) : null}
        {attached.data && rows.length === 0 ? (
          <StatusCopy>
            {formatMessage({
              id: "feature.postprocessing.panel.empty",
              defaultMessage:
                "No blueprint attached. Attach a blueprint to derive channels such as a dew point or a calibrated concentration.",
            })}
          </StatusCopy>
        ) : null}
        {rows.length ? (
          <ul className="flex flex-col gap-3">
            {rows.map((row) => (
              <PostprocessingItem
                key={row.id}
                deviceUuid={deviceUuid}
                postprocessing={row}
                measurements={measurements}
                algorithms={algorithms.data ?? []}
                latestVersion={latestById.get(row.blueprint_id)}
                canEdit={canEdit}
                onWire={() => setOpen({ kind: "wire", postprocessing: row })}
                onCalibrate={() => setOpen({ kind: "calibrate", postprocessing: row })}
                onBackfill={() => setOpen({ kind: "backfill", postprocessing: row })}
                onDetach={() => setOpen({ kind: "detach", postprocessing: row })}
              />
            ))}
          </ul>
        ) : null}
      </PanelFrame>
      {open?.kind === "attach" ? (
        <PostprocessingDialog
          deviceUuid={deviceUuid}
          measurements={measurements}
          blueprints={attachable}
          onClose={() => setOpen(null)}
        />
      ) : null}
      {open?.kind === "wire" ? (
        <PostprocessingDialog
          deviceUuid={deviceUuid}
          measurements={measurements}
          blueprints={attachable}
          postprocessing={open.postprocessing}
          onClose={() => setOpen(null)}
        />
      ) : null}
      {calibrating && calibratingVersion.data && algorithms.data ? (
        <CalibrationDialog
          deviceUuid={deviceUuid}
          postprocessing={calibrating}
          version={calibratingVersion.data}
          algorithms={algorithms.data}
          canEdit={canEdit}
          onClose={() => setOpen(null)}
        />
      ) : null}
      {open?.kind === "backfill" ? (
        <BackfillDialog
          deviceUuid={deviceUuid}
          postprocessing={open.postprocessing}
          canEdit={canEdit}
          onClose={() => setOpen(null)}
        />
      ) : null}
      <DetachPostprocessingDialog
        deviceUuid={deviceUuid}
        postprocessing={open?.kind === "detach" ? open.postprocessing : null}
        onClose={() => setOpen(null)}
      />
    </>
  );
}
