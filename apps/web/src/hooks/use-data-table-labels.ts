import type { DataTableProps } from "@mtt/ui/components/data-table";
import { useMemo } from "react";
import { useIntl } from "react-intl";

type DataTableLabels = Pick<
  DataTableProps<unknown>,
  | "previousPageLabel"
  | "nextPageLabel"
  | "pageRangeLabel"
  | "paginationLabel"
  | "selectAllLabel"
  | "clearSelectionLabel"
  | "selectedLabel"
  | "sortedLabel"
  | "resizedLabel"
>;

/** The copy every `DataTable` takes, spread onto it. */
export function useDataTableLabels(): DataTableLabels {
  const { formatMessage } = useIntl();
  return useMemo(
    () => ({
      previousPageLabel: formatMessage({ id: "common.dataTable.previousPage", defaultMessage: "Previous page" }),
      nextPageLabel: formatMessage({ id: "common.dataTable.nextPage", defaultMessage: "Next page" }),
      pageRangeLabel: (range) =>
        formatMessage(
          { id: "common.dataTable.range", defaultMessage: "{start, number} – {end, number} of {total, number}" },
          range,
        ),
      paginationLabel: formatMessage({ id: "common.dataTable.pagination", defaultMessage: "Pagination" }),
      selectAllLabel: formatMessage({
        id: "common.dataTable.selectAll",
        defaultMessage: "Select all rows on this page",
      }),
      clearSelectionLabel: formatMessage({ id: "common.dataTable.clearSelection", defaultMessage: "Clear selection" }),
      selectedLabel: (count) =>
        formatMessage(
          { id: "common.dataTable.selected", defaultMessage: "{count, plural, one {# selected} other {# selected}}" },
          { count },
        ),
      sortedLabel: (sort) =>
        formatMessage(
          {
            id: "common.dataTable.sorted",
            defaultMessage:
              "{direction, select, asc {Sorted by {column}, ascending} desc {Sorted by {column}, descending} other {Original order}}",
          },
          sort,
        ),
      resizedLabel: (resized) =>
        formatMessage(
          { id: "common.dataTable.resized", defaultMessage: "{column}: {width, number} pixels wide" },
          resized,
        ),
    }),
    [formatMessage],
  );
}
