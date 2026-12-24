import { Button } from "@mtt/ui/vendor/boardui/base/buttons/button";
import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { Modal } from "@/components/modal";
import { StatusCopy } from "@/components/status-copy";
import { errorMessages, readApiError } from "@/lib/api-errors";
import { dialogActionsClass } from "@/lib/dialog-actions";

const NAMED_FAILURES = 5;

type Failure<T> = { item: T; status: number | undefined; reason: string | undefined };

export type BulkDialogProps<T> = {
  title: string;
  description: string;
  confirmLabel: string;
  /** What it acts on, copied when the dialog opened: the live rows can change while it runs. */
  items: ReadonlyArray<T>;
  itemLabel: (item: T) => string;
  send: (item: T) => Promise<unknown>;
  /** After each run, with the items that failed. */
  onFinished: (failed: Array<T>) => void;
  onClose: () => void;
};

/** Confirms one action over several items and runs it, one request at a time: the API has no bulk routes. */
export function BulkDialog<T>({
  title,
  description,
  confirmLabel,
  items,
  itemLabel,
  send,
  onFinished,
  onClose,
}: BulkDialogProps<T>): ReactElement {
  const { formatMessage } = useIntl();
  const [done, setDone] = useState(0);
  // One mutation for the whole run: every successful one refetches all the queries on screen.
  const run = useMutation({
    mutationFn: async ({ pending, settled }: { pending: ReadonlyArray<T>; settled: Array<Failure<T>> }) => {
      const failures = [...settled];
      let throttled = false;
      for (const [index, item] of pending.entries()) {
        setDone(index);
        if (throttled) {
          failures.push({ item, status: 429, reason: undefined });
          continue;
        }
        try {
          // oxlint-disable-next-line no-await-in-loop -- in turn, so a throttled API is hit once and not by all of them.
          await send(item); // react-doctor-disable-line react-doctor/async-await-in-loop
        } catch (error) {
          const { status } = readApiError(error);
          throttled = status === 429;
          failures.push({ item, status, reason: throttled ? undefined : errorMessages(error)[0] });
        }
      }
      return failures;
    },
    onSuccess: (failures) => {
      onFinished(failures.map(({ item }) => item));
      if (failures.length === 0) {
        onClose();
      }
    },
  });

  const failures = run.data ?? [];
  // A conflict stays one however many times it is sent.
  const conflicts = failures.filter(({ status }) => status === 409);
  const retryable = failures.filter(({ status }) => status !== 409);
  const total = run.variables?.pending.length ?? items.length;

  return (
    <Modal
      open
      title={title}
      description={description}
      onClose={() => {
        if (!run.isPending) {
          onClose();
        }
      }}
    >
      <div className="flex flex-col gap-5">
        {failures.length > 0 ? (
          <div className="text-body-2-regular text-text-secondary">
            <StatusCopy>
              {formatMessage(
                {
                  id: "common.bulkDialog.failed",
                  defaultMessage: "{count, plural, one {# was not changed:} other {# were not changed:}}",
                },
                { count: failures.length },
              )}
            </StatusCopy>
            <ul className="mt-2 flex list-disc flex-col gap-1 ps-4">
              {failures.slice(0, NAMED_FAILURES).map(({ item, reason }, index) => (
                // react-doctor-disable-next-line react-doctor/no-array-index-as-key -- plain text lines, two devices can share a name
                <li key={index} className="wrap-anywhere">
                  {itemLabel(item)}
                  {reason ? `: ${reason}` : ""}
                </li>
              ))}
              {failures.length > NAMED_FAILURES ? (
                <li>
                  {formatMessage(
                    { id: "common.bulkDialog.more", defaultMessage: "and {count, number} more" },
                    { count: failures.length - NAMED_FAILURES },
                  )}
                </li>
              ) : null}
            </ul>
            {failures.some(({ status }) => status === 429) ? (
              <p className="mt-2">
                {formatMessage({
                  id: "common.bulkDialog.throttled",
                  defaultMessage: "The API limits how many changes it takes per minute. Wait a minute and try again.",
                })}
              </p>
            ) : null}
          </div>
        ) : null}
        <p role="status" className="text-body-2-regular text-text-secondary tabular-nums empty:hidden">
          {run.isPending
            ? formatMessage(
                { id: "common.bulkDialog.progress", defaultMessage: "{done, number} of {total, number}" },
                { done, total },
              )
            : null}
        </p>
        <div className={dialogActionsClass}>
          <Button type="button" variant="secondary" size="small" disabled={run.isPending} onClick={onClose}>
            {failures.length > 0
              ? formatMessage({ id: "common.bulkDialog.close", defaultMessage: "Close" })
              : formatMessage({ id: "common.bulkDialog.cancel", defaultMessage: "Cancel" })}
          </Button>
          {run.data && retryable.length === 0 ? null : (
            <Button
              type="button"
              size="small"
              disabled={run.isPending}
              onClick={() =>
                run.mutate(
                  run.data
                    ? { pending: retryable.map(({ item }) => item), settled: conflicts }
                    : { pending: items, settled: [] },
                )
              }
            >
              {run.data ? formatMessage({ id: "common.bulkDialog.retry", defaultMessage: "Try again" }) : confirmLabel}
            </Button>
          )}
        </div>
      </div>
    </Modal>
  );
}
