import type { Export } from "@mtt/contracts";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { progressOf } from "@/features/export/model";

/** How many of its days a running export has built, as a figure and a bar. */
export function ExportProgress({ row }: { row: Pick<Export, "days_done" | "days_total"> }): ReactElement {
  const { formatMessage } = useIntl();
  const text = formatMessage(
    {
      id: "feature.export.table.progress",
      defaultMessage: "{done} of {total, plural, one {# day} other {# days}}",
    },
    { done: row.days_done, total: row.days_total },
  );
  return (
    // Off: it changes every few seconds, and some of its callers are live regions.
    <div aria-live="off" className="flex w-full flex-col gap-1">
      <span aria-hidden className="text-caption-1-regular whitespace-nowrap text-text-secondary tabular-nums">
        {text}
      </span>
      <div
        className="h-1 w-full overflow-hidden rounded-full bg-background-tertiary-default"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={row.days_total}
        aria-valuenow={row.days_done}
        aria-label={text}
      >
        <div
          className="h-full w-(--fill) rounded-full bg-accent-500 transition-width"
          style={{ "--fill": `${progressOf(row) * 100}%` }}
        />
      </div>
    </div>
  );
}
