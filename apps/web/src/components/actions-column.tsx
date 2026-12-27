import type { ReactElement } from "react";
import type { IntlShape } from "react-intl";

/** What every table's column of row actions shares: pinned at the end, under a header only screen readers get. */
export function actionsColumn(formatMessage: IntlShape["formatMessage"]) {
  return {
    header: (): ReactElement => (
      <span className="sr-only">{formatMessage({ id: "common.table.actions", defaultMessage: "Actions" })}</span>
    ),
    enableSorting: false,
    size: 80,
    meta: { align: "end", pinned: true },
  } as const;
}
