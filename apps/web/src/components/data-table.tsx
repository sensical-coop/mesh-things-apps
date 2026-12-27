import { DataTable as Table } from "@mtt/ui/components/data-table";
import type { DataTableProps } from "@mtt/ui/components/data-table";
import type { ReactElement } from "react";
import { LoadError } from "@/components/load-error";
import type { LoadErrorProps } from "@/components/load-error";
import { useDataTableLabels } from "@/hooks/use-data-table-labels";

/** The table of `@mtt/ui`, in the reader's language. With the `query` of its rows, it says when they didn't load. */
export function DataTable<T>({
  query,
  loadError,
  ...props
}: Omit<DataTableProps<T>, "labels"> & {
  query?: LoadErrorProps["query"];
  /** What didn't load; none when the page itself explains it. */
  loadError?: string;
}): ReactElement {
  const labels = useDataTableLabels();
  return (
    <>
      {query && loadError ? (
        <LoadError query={query} className="px-5 py-4">
          {loadError}
        </LoadError>
      ) : null}
      {query?.isError && query.data === undefined ? null : <Table {...props} labels={labels} />}
    </>
  );
}
