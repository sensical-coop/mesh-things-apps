import { cx } from "@mtt/ui/utils/cx";
import { Button } from "@mtt/ui/vendor/boardui/base/buttons/button";
import {
  RiArrowDownLine,
  RiArrowLeftSLine,
  RiArrowRightSLine,
  RiArrowUpLine,
  RiExpandUpDownLine,
} from "@remixicon/react";
import type { RemixiconComponentType } from "@remixicon/react";
import { flexRender } from "@tanstack/react-table";
import {
  getCoreRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useLegacyTable,
} from "@tanstack/react-table/legacy";
import { useEffect, useRef, useState } from "react";
import type { ReactElement, ReactNode } from "react";

// ponytail: TanStack Table v9 column values are invariant across mixed columns.
// oxlint-disable-next-line typescript/no-explicit-any, no-unused-vars
export type DataTableColumn<T> = any;

/** What a column declares in `meta`: the header icon, and `end` for figures and row actions. */
export type DataTableColumnMeta = {
  icon?: RemixiconComponentType;
  align?: "end";
};

export type DataTableProps<T> = {
  data: Array<T>;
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
};

const PAGE_SIZE = 25;
const FADE = "3rem";

/** Header band: hairline below and between columns, as inset shadows so they never detach. */
const headClass =
  "h-10 bg-background-secondary-default px-3.5 text-start align-middle text-body-2-medium whitespace-nowrap text-text-secondary first:ps-4 last:pe-4 shadow-table-head last:shadow-table-head-end";

/** Which sides of a horizontally scrolling element have content clipped. */
function useClippedEdges() {
  const ref = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ start: false, end: false });

  useEffect(() => {
    const el = ref.current;
    if (!el) {
      return;
    }
    const update = () => {
      // A pixel of slack: fractional widths leave scrollLeft just short of the end.
      const start = el.scrollLeft > 1;
      const end = el.scrollLeft + el.clientWidth < el.scrollWidth - 1;
      setEdges((prev) => (prev.start === start && prev.end === end ? prev : { start, end }));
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

  return { ref, edges };
}

/** Fades the clipped sides, so a table wider than its panel reads as scrollable. */
function fadeMask({ start, end }: { start: boolean; end: boolean }): string | undefined {
  if (!start && !end) {
    return undefined;
  }
  return `linear-gradient(to right, ${start ? `transparent, black ${FADE}` : "black"}, ${
    end ? `black calc(100% - ${FADE}), transparent` : "black"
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
  data,
  columns,
  empty,
  getRowId,
  previousPageLabel = "Previous page",
  nextPageLabel = "Next page",
  pageRangeLabel = ({ start, end, total }) => `${start} – ${end} of ${total}`,
  paginationLabel = "Pagination",
  pageResetKey,
}: DataTableProps<T>): ReactElement {
  const [sorting, setSorting] = useState<Array<{ id: string; desc: boolean }>>([]);
  const [page, setPage] = useState({ index: 0, key: pageResetKey });
  // Refreshed data can be shorter than the page it was left on.
  const lastPage = Math.max(0, Math.ceil(data.length / PAGE_SIZE) - 1);
  const pagination = {
    pageIndex: page.key === pageResetKey ? Math.min(page.index, lastPage) : 0,
    pageSize: PAGE_SIZE,
  };
  const table = useLegacyTable({
    data: data as Array<never>,
    columns,
    onSortingChange: (updater) => {
      setSorting(updater);
      setPage({ index: 0, key: pageResetKey });
    },
    onPaginationChange: (updater) => {
      const next = typeof updater === "function" ? updater(pagination) : updater;
      setPage({ index: next.pageIndex, key: pageResetKey });
    },
    autoResetPageIndex: pageResetKey === undefined,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    state: { sorting, pagination },
    getRowId,
  });

  const { ref: scrollRef, edges } = useClippedEdges();
  const rows = table.getRowModel().rows;
  const total = data.length;
  const { pageIndex, pageSize } = pagination;
  const pageCount = Math.max(1, table.getPageCount());

  return (
    <div className="oa-arrive @container/table flex min-h-0 flex-col">
      <div ref={scrollRef} className="overflow-x-auto mask-(--fade-mask)" style={{ "--fade-mask": fadeMask(edges) }}>
        <table className="oa-cards w-full min-w-xl caption-bottom text-start text-body-2-regular tabular-nums">
          <thead>
            {table.getHeaderGroups().map((hg) => (
              <tr key={hg.id}>
                {hg.headers.map((header) => {
                  const canSort = header.column.getCanSort();
                  const sorted = header.column.getIsSorted();
                  // oxlint-disable-next-line typescript/no-unnecessary-type-assertion -- tsrs cannot resolve the legacy table's column types; tsc reads `meta` as any.
                  const meta = header.column.columnDef.meta as DataTableColumnMeta | undefined;
                  const Icon = meta?.icon;
                  return (
                    <th
                      key={header.id}
                      className={cx(
                        headClass,
                        meta?.align === "end" && "text-end",
                        canSort && "cursor-pointer select-none hover:text-text-primary",
                      )}
                      aria-sort={
                        canSort
                          ? sorted === "asc"
                            ? "ascending"
                            : sorted === "desc"
                              ? "descending"
                              : undefined
                          : undefined
                      }
                      tabIndex={canSort ? 0 : undefined}
                      onClick={canSort ? header.column.getToggleSortingHandler() : undefined}
                      onKeyDown={
                        canSort
                          ? (e) => {
                              if (e.key === "Enter" || e.key === " ") {
                                e.preventDefault();
                                header.column.toggleSorting();
                              }
                            }
                          : undefined
                      }
                    >
                      <span
                        className={cx(
                          "inline-flex items-center gap-1.5",
                          meta?.align === "end" && "w-full justify-end",
                        )}
                      >
                        {Icon ? <Icon aria-hidden className="size-3.5 shrink-0" /> : null}
                        {header.isPlaceholder ? null : flexRender(header.column.columnDef.header, header.getContext())}
                        {canSort ? (
                          sorted === "asc" ? (
                            <RiArrowUpLine aria-hidden className="size-3.5" />
                          ) : sorted === "desc" ? (
                            <RiArrowDownLine aria-hidden className="size-3.5" />
                          ) : (
                            <RiExpandUpDownLine aria-hidden className="size-3.5 opacity-50" />
                          )
                        ) : null}
                      </span>
                    </th>
                  );
                })}
              </tr>
            ))}
          </thead>
          <tbody>
            {rows.length ? (
              rows.map((row, index) => (
                <tr
                  key={row.id}
                  className={cx(
                    "text-text-primary transition-colors hover:bg-background-secondary-default",
                    // Every second row tinted halfway to the hover grey.
                    index % 2 === 1 ? "bg-background-row-alt" : "bg-background-primary-default",
                  )}
                >
                  {row.getVisibleCells().map((cell, column) => (
                    <td
                      key={cell.id}
                      data-label={
                        typeof cell.column.columnDef.header === "string" ? cell.column.columnDef.header : undefined
                      }
                      className={cx(
                        "h-10 px-3.5 py-1 align-middle whitespace-nowrap first:ps-4 last:pe-4",
                        // oxlint-disable-next-line typescript/no-unnecessary-type-assertion -- same as the header's `meta`.
                        (cell.column.columnDef.meta as DataTableColumnMeta | undefined)?.align === "end" && "text-end",
                      )}
                    >
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </td>
                  ))}
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={columns.length} className="h-24 px-4 text-center text-body-regular text-text-secondary">
                  {empty ?? "Nothing to show."}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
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
