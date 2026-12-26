import { DataTableBulkBar } from "@mtt/ui/components/data-table-bulk-bar";
import { DataTableTip } from "@mtt/ui/components/data-table-tip";
import { MAX_COLUMN, MIN_COLUMN, useColumnSizes } from "@mtt/ui/hooks/use-column-sizes";
import { useTableGrid } from "@mtt/ui/hooks/use-table-grid";
import { PAGE_SIZE, useTableView } from "@mtt/ui/hooks/use-table-view";
import type { TableView } from "@mtt/ui/hooks/use-table-view";
import { cx } from "@mtt/ui/utils/cx";
import { glide } from "@mtt/ui/utils/glide";
import { Button } from "@mtt/ui/vendor/boardui/base/buttons/button";
import { Checkbox } from "@mtt/ui/vendor/shadcn/checkbox";
import { RiArrowLeftSLine, RiArrowRightSLine, RiArrowUpLine } from "@remixicon/react";
import type { RemixiconComponentType } from "@remixicon/react";
import { flexRender } from "@tanstack/react-table";
import {
  getCoreRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useLegacyTable,
} from "@tanstack/react-table/legacy";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { ReactElement, ReactNode } from "react";
import { flushSync } from "react-dom";

// ponytail: TanStack Table v9 column values are invariant across mixed columns.
// oxlint-disable-next-line typescript/no-explicit-any, no-unused-vars
export type DataTableColumn<T> = any;

/**
 * What a column declares in `meta`: the header icon, `end` for figures and row actions, `pinned` for a last
 * column (the row actions) that stays in view while the others scroll under it, and `card: false` for one the
 * card layout leaves out.
 */
export type DataTableColumnMeta = {
  icon?: RemixiconComponentType;
  align?: "end";
  pinned?: boolean;
  card?: false;
};

export type SortDirection = "asc" | "desc" | "none";

/** Rows the user can pick, and what can be done with them. */
export type DataTableSelection<T> = {
  /** Names the row's checkbox. */
  rowLabel: (row: T) => string;
  canSelect: (row: T) => boolean;
  /** The bulk bar's buttons. `setSelected` replaces the selection by row id; an empty array clears it. */
  actions: (rows: Array<T>, setSelected: (ids: Array<string>) => void) => ReactNode;
};

export type DataTableProps<T> = {
  /** Names the table in this browser's storage, where the widths the user sets are kept. */
  id: string;
  /** `undefined` while it loads: the header is there and bars stand in for the rows. */
  data: Array<T> | undefined;
  columns: Array<DataTableColumn<T>>;
  empty?: ReactNode;
  getRowId?: (row: T) => string;
  previousPageLabel?: string;
  nextPageLabel?: string;
  /** The rows on screen out of all of them; `start` and `end` count from 1. */
  pageRangeLabel?: (range: { start: number; end: number; total: number }) => string;
  paginationLabel?: string;
  /**
   * For a table whose `data` refreshes itself: new data then keeps the reader's page, and only a change of this
   * key (its filters) or of the sort goes back to the first. Without it any new data does.
   */
  pageResetKey?: string;
  /**
   * For a table whose server sorts and pages: `data` is then the one page `view` (a `useTableView`) asks for, out of
   * `total` rows. `pending` while those on screen are still the previous ones.
   */
  remote?: { view: TableView; total: number; pending: boolean };
  selection?: DataTableSelection<T>;
  selectAllLabel?: string;
  clearSelectionLabel?: string;
  selectedLabel?: (count: number) => string;
  /** Said to screen readers, which don't see the rows move or the column grow. */
  sortedLabel?: (sort: { column: string; direction: SortDirection }) => string;
  resizedLabel?: (resize: { column: string; width: number }) => string;
};

const FADE = "3rem";
const NUDGE = 8;
const SELECT_COLUMN = 44;
const LOADING_ROWS = 6;
/** Uneven, so the bars read as text. */
const BAR_WIDTHS = ["w-3/4", "w-1/2", "w-2/3", "w-2/5", "w-3/5"];
/** One array for good: TanStack resets the page whenever its data is a new one. */
const NO_ROWS: Array<never> = [];

const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: "base" });

type SortableRow = {
  getValue: (column: string) => unknown;
  table: { atoms: { sorting: { get: () => Array<{ id: string; desc: boolean }> } } };
};

/**
 * Orders two cells, with empty ones last in both directions. It reads the direction from the table because TanStack
 * reverses the result when descending, and keeps the first `sortFn` it gets until the columns change.
 */
function compareCells(a: SortableRow, b: SortableRow, column: string): number {
  const x = a.getValue(column);
  const y = b.getValue(column);
  const blanks = Number(x == null || x === "") - Number(y == null || y === "");
  if (blanks !== 0) {
    return a.table.atoms.sorting.get().some((sort) => sort.id === column && sort.desc) ? -blanks : blanks;
  }
  return typeof x === "string" || typeof y === "string"
    ? collator.compare(String(x), String(y))
    : Number(x) - Number(y);
}

const defaultColumn = {
  minSize: MIN_COLUMN,
  maxSize: MAX_COLUMN,
  sortFn: compareCells,
  sortDescFirst: false,
  sortUndefined: false,
} as const;

/** Header band: hairline below and between columns, as inset shadows so they never detach. */
const headClass =
  "h-10 bg-background-secondary-default px-3.5 text-start align-middle text-body-2-medium whitespace-nowrap text-text-secondary first:ps-4 last:pe-4 shadow-table-head last:shadow-table-head-end";

/** Which sides of the scroller clip the table, and whether `oa.css` is showing its rows as cards. */
function useTableLayout() {
  const ref = useRef<HTMLDivElement>(null);
  const [layout, setLayout] = useState({ start: false, end: false, cards: false });

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) {
      return;
    }
    const update = () => {
      // A pixel of slack: fractional widths leave scrollLeft just short of the end.
      const start = el.scrollLeft > 1;
      const end = el.scrollLeft + el.clientWidth < el.scrollWidth - 1;
      const cards = el.firstElementChild !== null && getComputedStyle(el.firstElementChild).display !== "table";
      setLayout((prev) =>
        prev.start === start && prev.end === end && prev.cards === cards ? prev : { start, end, cards },
      );
    };
    update();
    el.addEventListener("scroll", update, { passive: true });
    const observer = new ResizeObserver(update);
    observer.observe(el);
    if (el.firstElementChild) {
      observer.observe(el.firstElementChild);
    }
    return () => {
      el.removeEventListener("scroll", update);
      observer.disconnect();
    };
  }, []);

  return { ref, layout };
}

/** Fades the clipped sides, so a table wider than its panel reads as scrollable. A pinned column stays solid. */
function fadeMask({ start, end }: { start: boolean; end: boolean }, pinned: number): string | undefined {
  if (!start && !end) {
    return undefined;
  }
  return `linear-gradient(to right, ${start ? `transparent, black ${FADE}` : "black"}, ${
    end
      ? `black calc(100% - ${pinned}px - ${FADE}), transparent calc(100% - ${pinned}px), black calc(100% - ${pinned}px)`
      : "black"
  })`;
}

/** First, last, the current page and its neighbours; `null` is an ellipsis. */
function pageWindow(pageIndex: number, pageCount: number): Array<number | null> {
  const shown = [...new Set([0, pageIndex - 1, pageIndex, pageIndex + 1, pageCount - 1])]
    .filter((page) => page >= 0 && page < pageCount)
    .sort((a, b) => a - b);
  return shown.flatMap((page, i) => {
    const prev = shown[i - 1];
    if (prev === undefined || page - prev === 1) {
      return [page];
    }
    // A single hidden page is shown instead of an ellipsis that would hide just one.
    return page - prev === 2 ? [prev + 1, page] : [null, page];
  });
}

export function DataTable<T>({
  id,
  data: loaded,
  columns,
  empty,
  getRowId,
  previousPageLabel = "Previous page",
  nextPageLabel = "Next page",
  pageRangeLabel = ({ start, end, total }) => `${start} – ${end} of ${total}`,
  paginationLabel = "Pagination",
  pageResetKey,
  remote,
  selection,
  selectAllLabel = "Select all rows on this page",
  clearSelectionLabel = "Clear selection",
  selectedLabel = (count) => `${count} selected`,
  sortedLabel = ({ column, direction }) => `${column}: ${direction}`,
  resizedLabel = ({ column, width }) => `${column}: ${width} px`,
}: DataTableProps<T>): ReactElement {
  const loading = loaded === undefined;
  const data: Array<T> = loaded ?? NO_ROWS;
  const total = remote ? remote.total : data.length;
  const ownView = useTableView(pageResetKey);
  const view = remote?.view ?? ownView;
  const { sorting } = view;
  // Refreshed data can be shorter than the page it was left on.
  const lastPage = Math.max(0, Math.ceil(total / PAGE_SIZE) - 1);
  const pagination = { pageIndex: Math.min(view.pageIndex, lastPage), pageSize: PAGE_SIZE };
  const [rowSelection, setRowSelection] = useState<Record<string, true>>({});
  const { sizes, resize, startResize } = useColumnSizes(id);
  const [status, setStatus] = useState("");
  const table = useLegacyTable({
    data: data as Array<never>,
    columns,
    defaultColumn,
    enableMultiSort: false,
    onSortingChange: (updater) => view.setSorting(typeof updater === "function" ? updater(sorting) : updater),
    onPaginationChange: (updater) =>
      view.setPageIndex((typeof updater === "function" ? updater(pagination) : updater).pageIndex),
    autoResetPageIndex: !remote && pageResetKey === undefined,
    manualSorting: remote !== undefined,
    manualPagination: remote !== undefined,
    rowCount: remote?.total,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    enableRowSelection: (row: { original: T }) => selection?.canSelect(row.original) ?? false,
    onRowSelectionChange: setRowSelection,
    isRowRangeSelectionEvent: (event: unknown) =>
      typeof event === "object" && event !== null && "shiftKey" in event && event.shiftKey === true,
    state: { sorting, pagination, rowSelection, columnSizing: sizes },
    getRowId,
  });

  const { ref: scrollRef, layout } = useTableLayout();
  const tableRef = useRef<HTMLTableElement>(null);
  const leafColumns = table.getVisibleLeafColumns();
  const last = leafColumns.at(-1);
  const lastColumn = last?.id;
  // Its width while pinned, which is its declared one: a table that scrolls has no slack to give it.
  // oxlint-disable-next-line typescript/no-unnecessary-type-assertion -- same as the header's `meta`.
  const pins = (last?.columnDef.meta as DataTableColumnMeta | undefined)?.pinned === true;
  const pinned = last && pins && !layout.cards && (layout.start || layout.end) ? last.getSize() : 0;
  const isPinned = (column: string) => pinned > 0 && column === lastColumn;
  // Cards have no room for either: they stay as they are without a selection.
  // The column is there while loading, or it would push the others aside when the rows arrive.
  // A page from the server says nothing of the others: with one, whoever passes `selection` decides.
  const selectable =
    selection !== undefined &&
    !layout.cards &&
    (loading || remote !== undefined || data.some((row) => selection.canSelect(row)));
  const selected = selectable
    ? table.getCoreRowModel().rows.filter((row) => rowSelection[row.id] && row.getCanSelect())
    : [];
  const setSelected = (ids: Array<string>) =>
    setRowSelection(Object.fromEntries(ids.map((row) => [row, true as const])));

  const columnName = (column: { id: string; columnDef: { header?: unknown } }) =>
    typeof column.columnDef.header === "string" ? column.columnDef.header : column.id;

  useTableGrid(tableRef, !layout.cards, (header, direction) => {
    const column = leafColumns[selectable ? header - 1 : header];
    if (!column || column.id === lastColumn) {
      return;
    }
    const width = resize(column.id, column.getSize() + direction * NUDGE);
    setStatus(resizedLabel({ column: columnName(column), width: width ?? column.getSize() }));
  });

  // The bar can take the focus with it when it goes.
  const barShown = selected.length > 0;
  const barWasShown = useRef(false);
  useEffect(() => {
    if (barWasShown.current && !barShown && document.activeElement === document.body) {
      tableRef.current?.querySelector<HTMLElement>("[tabindex='0']")?.focus({ preventScroll: true });
    }
    barWasShown.current = barShown;
  }, [barShown]);

  const rows = table.getRowModel().rows;
  const { pageIndex, pageSize } = pagination;
  const pageCount = Math.max(1, table.getPageCount());

  return (
    <div className="@container/table flex min-h-0 flex-col">
      <span role="status" className="sr-only">
        {status}
      </span>
      <span role="status" className="sr-only">
        {barShown ? selectedLabel(selected.length) : ""}
      </span>
      <div
        ref={scrollRef}
        className="overflow-x-auto mask-(--fade-mask)"
        style={{ "--fade-mask": fadeMask(layout, pinned) }}
      >
        <table
          ref={tableRef}
          role={layout.cards ? undefined : "grid"}
          aria-multiselectable={selectable ? true : undefined}
          aria-busy={loading || remote?.pending === true}
          className="oa-cards w-full min-w-(--table-min) table-fixed caption-bottom text-start text-body-2-regular tabular-nums"
          style={{
            "--table-min": `${table.getTotalSize() + (selectable ? SELECT_COLUMN : 0)}px`,
            "--table-pinned": `${pinned}px`,
          }}
        >
          <colgroup>
            {selectable ? <col className="w-(--col)" style={{ "--col": `${SELECT_COLUMN}px` }} /> : null}
            {/* The last column takes the slack, so the edge being dragged is the only one that moves. */}
            {leafColumns.map((column) =>
              column.id === lastColumn ? (
                <col key={column.id} />
              ) : (
                <col key={column.id} className="w-(--col)" style={{ "--col": `${column.getSize()}px` }} />
              ),
            )}
          </colgroup>
          <thead>
            {table.getHeaderGroups().map((hg) => (
              <tr key={hg.id}>
                {selectable ? (
                  <th className={headClass}>
                    <Checkbox
                      aria-label={selectAllLabel}
                      disabled={loading}
                      checked={table.getIsAllPageRowsSelected()}
                      indeterminate={table.getIsSomePageRowsSelected()}
                      onCheckedChange={(checked) => table.toggleAllPageRowsSelected(checked)}
                    />
                  </th>
                ) : null}
                {hg.headers.map((header) => {
                  const { column } = header;
                  const canSort = column.getCanSort();
                  const sorted = column.getIsSorted();
                  // oxlint-disable-next-line typescript/no-unnecessary-type-assertion -- tsrs cannot resolve the legacy table's column types; tsc reads `meta` as any.
                  const meta = column.columnDef.meta as DataTableColumnMeta | undefined;
                  const Icon = meta?.icon;
                  const label = (
                    <>
                      {Icon ? <Icon aria-hidden className="size-3.5 shrink-0" /> : null}
                      <span className="truncate">
                        {header.isPlaceholder ? null : flexRender(column.columnDef.header, header.getContext())}
                      </span>
                    </>
                  );
                  const labelClass = cx(
                    "flex w-full min-w-0 items-center gap-1.5",
                    meta?.align === "end" && "justify-end",
                  );
                  const sort = () => {
                    setStatus(
                      sortedLabel({ column: columnName(column), direction: column.getNextSortingOrder() || "none" }),
                    );
                    if (tableRef.current) {
                      glide(tableRef.current, () => flushSync(() => column.toggleSorting()));
                    }
                  };
                  return (
                    <th
                      key={header.id}
                      data-card={meta?.card === false ? "off" : undefined}
                      className={cx(headClass, isPinned(column.id) ? "sticky inset-e-0 z-10" : "relative")}
                      aria-sort={sorted ? (sorted === "asc" ? "ascending" : "descending") : undefined}
                    >
                      {canSort ? (
                        <button
                          type="button"
                          className={cx(
                            labelClass,
                            "group h-10 cursor-pointer outline-hidden select-none hover:text-text-primary",
                          )}
                          onClick={sort}
                        >
                          {label}
                          <RiArrowUpLine
                            aria-hidden
                            className={cx(
                              "size-3.5 shrink-0 transition duration-200 ease-out motion-reduce:transition-none",
                              // Before an end-aligned label, so the label ends where the figures under it do.
                              meta?.align === "end" && "order-first",
                              !sorted &&
                                "opacity-0 group-hover:opacity-50 group-focus-visible:opacity-50 pointer-coarse:opacity-50",
                              sorted === "desc" && "rotate-180",
                            )}
                          />
                        </button>
                      ) : (
                        <span className={labelClass}>{label}</span>
                      )}
                      {layout.cards || column.id === lastColumn ? null : (
                        <span
                          aria-hidden
                          className="absolute inset-y-0 -inset-e-1.5 z-10 w-3 cursor-col-resize touch-none opacity-0 transition-opacity select-none after:absolute after:inset-y-2 after:inset-s-1/2 after:w-0.5 after:-translate-x-1/2 after:rounded-full after:bg-border-focus-ring hover:opacity-100 active:opacity-100"
                          onPointerDown={(event) => startResize(event, column.id, column.getSize())}
                          onDoubleClick={() => resize(column.id, null)}
                        />
                      )}
                    </th>
                  );
                })}
              </tr>
            ))}
          </thead>
          {/* A new key, so the rows fade in where the bars were. */}
          <tbody
            key={loading ? "loading" : "rows"}
            className={cx(!loading && "oa-arrive", remote?.pending && "opacity-60")}
          >
            {loading ? (
              Array.from({ length: LOADING_ROWS }, (_, row) => (
                <tr key={row} className={row % 2 === 1 ? "bg-background-row-alt" : "bg-background-primary-default"}>
                  {selectable ? <td className="h-(--table-row)" /> : null}
                  {leafColumns.map((column, index) => (
                    <td
                      key={column.id}
                      data-label={typeof column.columnDef.header === "string" ? column.columnDef.header : undefined}
                      data-card={
                        // oxlint-disable-next-line typescript/no-unnecessary-type-assertion -- same as the header's `meta`.
                        (column.columnDef.meta as DataTableColumnMeta | undefined)?.card === false ? "off" : undefined
                      }
                      className="h-(--table-row) px-3.5 py-(--table-cell-y) align-middle first:ps-4 last:pe-4"
                    >
                      <span
                        aria-hidden
                        className={cx(
                          "oa-skeleton-bar block h-3 max-w-40",
                          BAR_WIDTHS[(row * 2 + index) % BAR_WIDTHS.length],
                          // oxlint-disable-next-line typescript/no-unnecessary-type-assertion -- same as the header's `meta`.
                          (column.columnDef.meta as DataTableColumnMeta | undefined)?.align === "end" && "ms-auto",
                        )}
                      />
                    </td>
                  ))}
                </tr>
              ))
            ) : rows.length ? (
              rows.map((row, index) => (
                <tr
                  key={row.id}
                  aria-selected={selectable ? row.getIsSelected() : undefined}
                  className={cx(
                    "text-text-primary transition-colors hover:bg-background-secondary-default",
                    // Every second row tinted halfway to the hover grey.
                    index % 2 === 1 ? "bg-background-row-alt" : "bg-background-primary-default",
                    selectable && row.getIsSelected() && "bg-background-secondary-default",
                  )}
                >
                  {selectable ? (
                    <td className="h-(--table-row) px-3.5 align-middle first:ps-4">
                      <Checkbox
                        aria-label={selection.rowLabel(row.original)}
                        checked={row.getIsSelected()}
                        disabled={!row.getCanSelect()}
                        // Shift would select the text of the rows in between too.
                        onMouseDown={(event) => event.shiftKey && event.preventDefault()}
                        onCheckedChange={(checked, { event }) =>
                          row.getToggleSelectedHandler()({
                            target: { checked },
                            shiftKey: "shiftKey" in event && event.shiftKey,
                          })
                        }
                      />
                    </td>
                  ) : null}
                  {row.getVisibleCells().map((cell) => (
                    <td
                      key={cell.id}
                      data-label={
                        typeof cell.column.columnDef.header === "string" ? cell.column.columnDef.header : undefined
                      }
                      data-card={
                        // oxlint-disable-next-line typescript/no-unnecessary-type-assertion -- same as the header's `meta`.
                        (cell.column.columnDef.meta as DataTableColumnMeta | undefined)?.card === false
                          ? "off"
                          : undefined
                      }
                      className={cx(
                        "h-(--table-row) overflow-x-clip px-3.5 py-(--table-cell-y) align-middle text-ellipsis whitespace-nowrap first:ps-4 last:pe-4",
                        // oxlint-disable-next-line typescript/no-unnecessary-type-assertion -- same as the header's `meta`.
                        (cell.column.columnDef.meta as DataTableColumnMeta | undefined)?.align === "end" && "text-end",
                        isPinned(cell.column.id) && "sticky inset-e-0 z-2 bg-inherit",
                      )}
                    >
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </td>
                  ))}
                </tr>
              ))
            ) : (
              <tr>
                <td
                  colSpan={leafColumns.length + (selectable ? 1 : 0)}
                  className="h-24 px-4 text-center text-body-regular text-text-secondary"
                >
                  {empty ?? "Nothing to show."}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <DataTableTip tableRef={tableRef} />
      {selection && barShown ? (
        <DataTableBulkBar
          count={selectedLabel(selected.length)}
          clearLabel={clearSelectionLabel}
          onClear={() => setSelected([])}
        >
          {selection.actions(
            selected.map((row) => row.original),
            setSelected,
          )}
        </DataTableBulkBar>
      ) : null}
      {total > pageSize ? (
        <div className="flex h-12 min-w-0 shrink-0 items-center justify-end gap-3 border-t border-separator-border px-4">
          <p className="text-body-2-regular whitespace-nowrap text-text-secondary tabular-nums">
            {pageRangeLabel({
              start: pageIndex * pageSize + 1,
              end: Math.min((pageIndex + 1) * pageSize, total),
              total,
            })}
          </p>
          <nav aria-label={paginationLabel} className="flex items-center gap-0.5">
            <Button
              type="button"
              variant="ghost"
              size="xs"
              iconOnly
              leadingIcon={RiArrowLeftSLine}
              aria-label={previousPageLabel}
              disabled={!table.getCanPreviousPage()}
              onClick={() => table.previousPage()}
            />
            {pageWindow(pageIndex, pageCount).map((page, i) =>
              page === null ? (
                <span
                  key={`gap-${i}`}
                  aria-hidden
                  className="w-6 text-center text-body-2-regular text-text-secondary max-md:hidden"
                >
                  …
                </span>
              ) : (
                <button
                  key={page}
                  type="button"
                  aria-current={page === pageIndex ? "page" : undefined}
                  onClick={() => table.setPageIndex(page)}
                  className={cx(
                    "size-7 cursor-pointer rounded-md text-body-2-regular text-text-secondary tabular-nums outline-hidden hover:bg-background-primary-hover focus-visible:ring-2 focus-visible:ring-border-focus-ring max-md:hidden",
                    page === pageIndex &&
                      "bg-background-tertiary-default text-body-2-medium text-text-primary max-md:inline-block",
                  )}
                >
                  {page + 1}
                </button>
              ),
            )}
            <Button
              type="button"
              variant="ghost"
              size="xs"
              iconOnly
              leadingIcon={RiArrowRightSLine}
              aria-label={nextPageLabel}
              disabled={!table.getCanNextPage()}
              onClick={() => table.nextPage()}
            />
          </nav>
        </div>
      ) : null}
    </div>
  );
}
