import type { DataTableProps } from "@mtt/ui/components/data-table";
import { useMemo } from "react";
import { useIntl } from "react-intl";

type DataTableLabels = Pick<
  DataTableProps<unknown>,
  "previousPageLabel" | "nextPageLabel" | "pageRangeLabel" | "paginationLabel"
>;

/** The pagination copy every `DataTable` takes, spread onto it. */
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
    }),
    [formatMessage],
  );
}
