import { DataTable as Table } from "@mtt/ui/components/data-table";
import type { DataTableProps } from "@mtt/ui/components/data-table";
import type { ReactElement } from "react";
import { useDataTableLabels } from "@/hooks/use-data-table-labels";

/** The table of `@mtt/ui`, in the reader's language. */
export function DataTable<T>(props: Omit<DataTableProps<T>, "labels">): ReactElement {
  return <Table {...props} labels={useDataTableLabels()} />;
}
