import { useState } from "react";

export const PAGE_SIZE = 25;

export const lastPageOf = (total: number): number => Math.max(0, Math.ceil(total / PAGE_SIZE) - 1);

export type TableSorting = Array<{ id: string; desc: boolean }>;

/** What a `DataTable` shows of its rows: how they are sorted and which page. */
export type TableView = {
  sorting: TableSorting;
  /** From 0. */
  pageIndex: number;
  setSorting: (sorting: TableSorting) => void;
  setPageIndex: (index: number) => void;
};

/** Goes back to the first page when the sort changes or `resetKey` (the table's filters) does. */
export function useTableView(resetKey?: string): TableView {
  const [sorting, setSorting] = useState<TableSorting>([]);
  const [page, setPage] = useState({ index: 0, key: resetKey });
  return {
    sorting,
    pageIndex: page.key === resetKey ? page.index : 0,
    setSorting: (next) => {
      setSorting(next);
      setPage({ index: 0, key: resetKey });
    },
    setPageIndex: (index) => setPage({ index, key: resetKey }),
  };
}
