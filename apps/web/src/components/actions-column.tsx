import type { ReactElement } from "react";
import type { IntlShape } from "react-intl";

/**
 * What every table's column of row actions shares: pinned at the end, as wide as its buttons, under a header only
 * screen readers get.
 */
export function actionsColumn(formatMessage: IntlShape["formatMessage"]) {
  return {
    header: (): ReactElement => (
      <span className="sr-only">{formatMessage({ id: "common.table.actions", defaultMessage: "Actions" })}</span>
    ),
    enableSorting: false,
    // One icon button, while the rows load.
    size: 62,
    minSize: 0,
    meta: { align: "end", pinned: true, fit: true },
  } as const;
}
