import type { DevicePostprocessing } from "@mtt/contracts";
import { BackfillStatus } from "@mtt/domain/postprocessing/status";
import { playSound } from "@mtt/ui/sound";
import { Button } from "@mtt/ui/vendor/boardui/base/buttons/button";
import { FieldGroup } from "@mtt/ui/vendor/shadcn/field";
import { Input } from "@mtt/ui/vendor/shadcn/input";
import { useMutation, useQuery } from "@tanstack/react-query";
import type { FormEvent, ReactElement } from "react";
import { useIntl } from "react-intl";
import { ErrorList } from "@/components/error-list";
import { FormCheckbox } from "@/components/form/form-checkbox";
import { FormField } from "@/components/form/form-field";
import { Modal } from "@/components/modal";
import { StateLabel } from "@/components/state-label";
import { localInputToIso } from "@/features/postprocessing/model";
import { postprocessingRepository } from "@/features/postprocessing/repository";
import { useArrivals } from "@/hooks/use-arrivals";
import { useFormatters } from "@/hooks/use-formatters";
import { errorMessages } from "@/lib/api-errors";
import { dialogActionsClass, formActionsClass } from "@/lib/dialog-actions";

const isUnderway = ({ status }: { status: BackfillStatus }) =>
  status === BackfillStatus.Pending || status === BackfillStatus.Running;

export type BackfillDialogProps = {
  deviceUuid: string;
  postprocessing: DevicePostprocessing;
  canEdit: boolean;
  onClose: () => void;
};

/** Recompute stored history: a new postprocessing or a corrected calibration only affects live readings. */
export function BackfillDialog({ deviceUuid, postprocessing, canEdit, onClose }: BackfillDialogProps): ReactElement {
  const { formatMessage } = useIntl();
  const { formatWhen } = useFormatters();
  const backfills = useQuery({
    ...postprocessingRepository.backfills(deviceUuid, postprocessing.id),
    refetchInterval: (query) => (query.state.data?.some(isUnderway) ? 5000 : false),
    // To tell when it ends, for who left the tab waiting.
    refetchIntervalInBackground: true,
  });
  useArrivals(
    { backfills: backfills.data?.filter((row) => !isUnderway(row)) },
    (row) => row.id,
    (ended) => playSound(ended.some((row) => row.status === BackfillStatus.Failed) ? "error" : "success"),
  );
  const request = useMutation(postprocessingRepository.backfill());
  const statusLabel = {
    [BackfillStatus.Pending]: formatMessage({
      id: "feature.postprocessing.backfill.pending",
      defaultMessage: "Queued",
    }),
    [BackfillStatus.Running]: formatMessage({
      id: "feature.postprocessing.backfill.running",
      defaultMessage: "Running",
    }),
    [BackfillStatus.Done]: formatMessage({ id: "feature.postprocessing.backfill.done", defaultMessage: "Done" }),
    [BackfillStatus.Failed]: formatMessage({ id: "feature.postprocessing.backfill.failed", defaultMessage: "Failed" }),
  };

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const start = localInputToIso(String(form.get("start") ?? ""));
    if (!start) {
      return;
    }
    request.mutate({
      deviceUuid,
      postprocessingId: postprocessing.id,
      data: {
        start,
        stop: localInputToIso(String(form.get("stop") ?? "")),
        include_dependants: form.get("include_dependants") === "on",
      },
    });
  }

  return (
    <Modal
      title={formatMessage(
        { id: "feature.postprocessing.backfill.title", defaultMessage: "Recompute history of {name}" },
        { name: postprocessing.blueprint_name },
      )}
      description={formatMessage({
        id: "feature.postprocessing.backfill.description",
        defaultMessage:
          "Recomputes outputs for stored readings, using each period's calibration, if any. Replaces derived outputs, up to 90 days per request. Backfilled values do not raise alarms.",
      })}
      onClose={onClose}
    >
      <div className="flex flex-col gap-6">
        {canEdit ? (
          <form className="flex flex-col gap-5" onSubmit={onSubmit}>
            <FieldGroup>
              <div className="grid gap-3 sm:grid-cols-2">
                <FormField
                  id="backfill-start"
                  label={formatMessage({ id: "feature.postprocessing.backfill.start", defaultMessage: "From" })}
                >
                  <Input id="backfill-start" name="start" type="datetime-local" required />
                </FormField>
                <FormField
                  id="backfill-stop"
                  label={formatMessage({ id: "feature.postprocessing.backfill.stop", defaultMessage: "Until" })}
                  hint={formatMessage({
                    id: "feature.postprocessing.backfill.stopHint",
                    defaultMessage: "Blank: now.",
                  })}
                >
                  <Input id="backfill-stop" name="stop" type="datetime-local" />
                </FormField>
              </div>
              <FormCheckbox
                id="backfill-dependants"
                name="include_dependants"
                label={formatMessage({
                  id: "feature.postprocessing.backfill.dependants",
                  defaultMessage: "Also recompute metrics that use the outputs of this one.",
                })}
              />
            </FieldGroup>
            <ErrorList messages={request.error ? errorMessages(request.error) : []} />
            <div className={formActionsClass}>
              <Button type="submit" size="xs" disabled={request.isPending}>
                {request.isPending
                  ? formatMessage({ id: "feature.postprocessing.backfill.requesting", defaultMessage: "Requesting" })
                  : formatMessage({ id: "feature.postprocessing.backfill.request", defaultMessage: "Recompute" })}
              </Button>
            </div>
          </form>
        ) : null}
        <section className="flex flex-col gap-2">
          <h3 className="text-caption-1-medium text-text-secondary">
            {formatMessage({ id: "feature.postprocessing.backfill.requests", defaultMessage: "Requests" })}
          </h3>
          {backfills.data?.length ? (
            <ul className="flex flex-col gap-2">
              {backfills.data.map((row) => (
                <li key={row.id} className="flex min-w-0 flex-col gap-0.5">
                  <div className="flex min-w-0 flex-wrap items-center gap-2 text-body-regular text-text-primary">
                    <StateLabel tone={row.status === BackfillStatus.Failed ? "error" : undefined}>
                      {statusLabel[row.status]}
                    </StateLabel>
                    <span className="min-w-0 wrap-break-word">
                      {formatWhen(row.start)} → {row.stop ? formatWhen(row.stop) : "—"}
                    </span>
                  </div>
                  <p className="text-caption-1-regular text-text-tertiary">
                    {formatMessage(
                      {
                        id: "feature.postprocessing.backfill.points",
                        defaultMessage: "{count, plural, one {# value} other {# values}} written",
                      },
                      { count: row.points_published },
                    )}
                    {row.error ? ` · ${row.error}` : ""}
                  </p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-body-regular text-text-tertiary">
              {formatMessage({ id: "feature.postprocessing.backfill.none", defaultMessage: "None yet." })}
            </p>
          )}
        </section>
        <div className={dialogActionsClass}>
          <Button type="button" variant="secondary" size="xs" onClick={onClose}>
            {formatMessage({ id: "feature.postprocessing.backfill.close", defaultMessage: "Close" })}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
