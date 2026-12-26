import type { Algorithm, DeviceMeasurement, DevicePostprocessing } from "@mtt/contracts";
import { formatUnit } from "@mtt/domain/measurement/unit";
import { Button } from "@mtt/ui/vendor/boardui/base/buttons/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@mtt/ui/vendor/shadcn/dropdown-menu";
import {
  RiArrowRightLine,
  RiDeleteBinLine,
  RiErrorWarningLine,
  RiHistoryLine,
  RiMoreLine,
  RiSettings3Line,
  RiEqualizerLine,
} from "@remixicon/react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useState } from "react";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { IconTooltip } from "@/components/icon-tooltip";
import { blueprintRepository } from "@/features/blueprint/repository";
import { calibratedSteps } from "@/features/postprocessing/model";
import { postprocessingRepository } from "@/features/postprocessing/repository";
import { PostprocessingChannel } from "@/features/postprocessing/ui/postprocessing-channel";
import { PostprocessingStateLabel } from "@/features/postprocessing/ui/postprocessing-state-label";
import { StartRefusedDialog } from "@/features/postprocessing/ui/start-refused-dialog";
import { errorMessages } from "@/lib/api-errors";
import { channelShortName } from "@/lib/measurement";
import { routes } from "@/router";

export type PostprocessingItemProps = {
  deviceUuid: string;
  postprocessing: DevicePostprocessing;
  measurements: ReadonlyArray<DeviceMeasurement>;
  algorithms: ReadonlyArray<Algorithm>;
  /** The blueprint's newest version number, when the caller can see the blueprint. */
  latestVersion: number | undefined;
  canEdit: boolean;
  onWire: () => void;
  onCalibrate: () => void;
  onBackfill: () => void;
  onDetach: () => void;
};

/** One blueprint running (or waiting to) on a device: what it reads, what it writes, what's missing. */
export function PostprocessingItem({
  deviceUuid,
  postprocessing,
  measurements,
  algorithms,
  latestVersion,
  canEdit,
  onWire,
  onCalibrate,
  onBackfill,
  onDetach,
}: PostprocessingItemProps): ReactElement {
  const { formatMessage } = useIntl();
  const actionsLabel = formatMessage(
    { id: "feature.postprocessing.item.actions", defaultMessage: "Actions for {name}" },
    { name: postprocessing.blueprint_name },
  );
  const version = useQuery(blueprintRepository.version(postprocessing.blueprint_id, postprocessing.blueprint_version));
  const [refused, setRefused] = useState<Array<string>>([]);
  const toggle = useMutation({
    ...postprocessingRepository.update(),
    onSuccess: () => {
      setRefused([]);
    },
    onError: (error) => setRefused(errorMessages(error)),
  });
  const byId = new Map(measurements.map((row) => [row.id, row]));
  const calibrates = version.data ? calibratedSteps(version.data, algorithms).length > 0 : false;
  const slots = version.data?.inputs.map((input) => input.slot) ?? Object.keys(postprocessing.input_bindings);
  const newer = latestVersion !== undefined && latestVersion > postprocessing.blueprint_version;

  return (
    <li className="flex flex-col gap-4 rounded-xl border border-separator-border bg-background-primary-default p-4">
      <div className="flex min-w-0 flex-wrap items-center justify-between gap-2">
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <Link
            to={routes.blueprint}
            params={{ blueprintId: postprocessing.blueprint_id }}
            className="min-w-0 rounded-full text-body-medium wrap-break-word text-text-primary outline-hidden hover:underline hover:underline-offset-2 focus-visible:ring-2 focus-visible:ring-border-focus-ring"
          >
            {postprocessing.blueprint_name}
          </Link>
          <span className="text-caption-1-regular text-text-tertiary tabular-nums">
            v{postprocessing.blueprint_version}
          </span>
          <PostprocessingStateLabel postprocessing={postprocessing} />
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {canEdit ? (
            <Button
              type="button"
              size="xs"
              variant={postprocessing.is_enabled ? "secondary" : "primary"}
              disabled={toggle.isPending}
              onClick={() =>
                toggle.mutate({
                  deviceUuid,
                  postprocessingId: postprocessing.id,
                  data: { is_enabled: !postprocessing.is_enabled },
                })
              }
            >
              {postprocessing.is_enabled
                ? formatMessage({ id: "feature.postprocessing.item.stop", defaultMessage: "Stop" })
                : formatMessage({ id: "feature.postprocessing.item.start", defaultMessage: "Start" })}
            </Button>
          ) : null}
          <DropdownMenu>
            <IconTooltip label={actionsLabel}>
              <DropdownMenuTrigger
                render={
                  <Button
                    type="button"
                    size="xs"
                    variant="secondary"
                    iconOnly
                    leadingIcon={RiMoreLine}
                    aria-label={actionsLabel}
                  />
                }
              />
            </IconTooltip>
            <DropdownMenuContent align="end" className="w-auto min-w-48">
              {canEdit ? (
                <DropdownMenuItem onClick={onWire}>
                  <RiSettings3Line aria-hidden />
                  {formatMessage({ id: "feature.postprocessing.item.wiring", defaultMessage: "Settings" })}
                </DropdownMenuItem>
              ) : null}
              {calibrates ? (
                <DropdownMenuItem onClick={onCalibrate}>
                  <RiEqualizerLine aria-hidden />
                  {formatMessage({ id: "feature.postprocessing.item.calibration", defaultMessage: "Calibration" })}
                </DropdownMenuItem>
              ) : null}
              <DropdownMenuItem onClick={onBackfill}>
                <RiHistoryLine aria-hidden />
                {formatMessage({ id: "feature.postprocessing.item.backfill", defaultMessage: "Recompute history" })}
              </DropdownMenuItem>
              {canEdit ? (
                <>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem variant="destructive" onClick={onDetach}>
                    <RiDeleteBinLine aria-hidden />
                    {formatMessage({ id: "feature.postprocessing.item.detach", defaultMessage: "Detach blueprint" })}
                  </DropdownMenuItem>
                </>
              ) : null}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
      <div className="grid items-start gap-3 @lg:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]">
        <div className="flex min-w-0 flex-col gap-2">
          <p className="text-caption-1-medium text-text-secondary">
            {formatMessage({ id: "feature.postprocessing.item.reads", defaultMessage: "Inputs" })}
          </p>
          <ul className="flex flex-col gap-1.5">
            {slots.map((slot) => {
              const bound = postprocessing.input_bindings[slot];
              const row = bound ? byId.get(bound) : undefined;
              return (
                <PostprocessingChannel
                  key={slot}
                  name={
                    row
                      ? (row.measurement_type.display_name ?? channelShortName(row.measurement_type.channel))
                      : formatMessage({ id: "feature.postprocessing.item.unbound", defaultMessage: "not bound" })
                  }
                  detail={row ? `${slot} ← ${row.measurement_type.channel}` : slot}
                  missing={!row}
                />
              );
            })}
          </ul>
        </div>
        <RiArrowRightLine aria-hidden className="mt-7 hidden size-4 text-text-tertiary @lg:block" />
        <div className="flex min-w-0 flex-col gap-2">
          <p className="text-caption-1-medium text-text-secondary">
            {formatMessage({ id: "feature.postprocessing.item.writes", defaultMessage: "Outputs" })}
          </p>
          <ul className="flex flex-col gap-1.5">
            {postprocessing.outputs.map((output) => (
              <PostprocessingChannel
                key={output.measurement_id}
                name={output.unit ? `${output.field_name} (${formatUnit(output.unit)})` : output.field_name}
                detail={output.channel}
              />
            ))}
          </ul>
        </div>
      </div>
      {postprocessing.problems.length ? (
        <ul
          role="status"
          className="flex flex-col gap-1 rounded-lg border border-warning-border bg-warning-background px-3 py-2"
        >
          {postprocessing.problems.map((problem) => (
            <li key={problem} className="flex items-start gap-2 text-caption-1-regular text-status-yellow-text">
              <RiErrorWarningLine aria-hidden className="mt-0.5 size-3.5 shrink-0" />
              {problem}
            </li>
          ))}
        </ul>
      ) : null}
      {newer ? (
        <p className="flex flex-wrap items-center gap-2 text-caption-1-regular text-text-secondary">
          {formatMessage(
            {
              id: "feature.postprocessing.item.newerVersion",
              defaultMessage: "Version {number} is available. Move to it from Settings.",
            },
            { number: latestVersion },
          )}
          {canEdit ? (
            <Button type="button" size="xs" variant="secondary" onClick={onWire}>
              {formatMessage({ id: "feature.postprocessing.item.wiring", defaultMessage: "Settings" })}
            </Button>
          ) : null}
        </p>
      ) : null}
      <StartRefusedDialog
        reasons={refused}
        blueprintName={postprocessing.blueprint_name}
        onCalibrate={calibrates ? onCalibrate : undefined}
        onClose={() => setRefused([])}
      />
    </li>
  );
}
