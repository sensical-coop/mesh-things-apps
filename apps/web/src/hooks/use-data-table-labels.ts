import type { DataTableLabels } from "@mtt/ui/components/data-table";
import { useMemo } from "react";
import { useIntl } from "react-intl";

export function useDataTableLabels(): DataTableLabels {
  const { formatMessage } = useIntl();
  return useMemo(
    () => ({
      previousPage: formatMessage({ id: "common.dataTable.previousPage", defaultMessage: "Previous page" }),
      nextPage: formatMessage({ id: "common.dataTable.nextPage", defaultMessage: "Next page" }),
      pageRange: (range) =>
        formatMessage(
          { id: "common.dataTable.range", defaultMessage: "{start, number} – {end, number} of {total, number}" },
          range,
        ),
      pagination: formatMessage({ id: "common.dataTable.pagination", defaultMessage: "Pagination" }),
      selectAll: formatMessage({
        id: "common.dataTable.selectAll",
        defaultMessage: "Select all rows on this page",
      }),
      clearSelection: formatMessage({ id: "common.dataTable.clearSelection", defaultMessage: "Clear selection" }),
      selected: (count) =>
        formatMessage(
          { id: "common.dataTable.selected", defaultMessage: "{count, plural, one {# selected} other {# selected}}" },
          { count },
        ),
      sorted: (sort) =>
        formatMessage(
          {
            id: "common.dataTable.sorted",
            defaultMessage:
              "{direction, select, asc {Sorted by {column}, ascending} desc {Sorted by {column}, descending} other {Original order}}",
          },
          sort,
        ),
      resized: (resized) =>
        formatMessage(
          { id: "common.dataTable.resized", defaultMessage: "{column}: {width, number} pixels wide" },
          resized,
        ),
    }),
    [formatMessage],
  );
}
