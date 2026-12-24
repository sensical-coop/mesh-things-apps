import { useEffect, useLayoutEffect, useRef } from "react";
import type { RefObject } from "react";

const CONTROL =
  "a[href], button:not(:disabled), input, select, textarea, [role='checkbox']:not([aria-disabled='true'])";
const PAGE_ROWS = 10;

const cellsOf = (table: HTMLTableElement) => [...table.rows].flatMap((row) => [...row.cells]);

/** Base UI puts a hidden `input` beside each checkbox; it isn't a control of its own. */
const controlsOf = (cell: Element) =>
  [...cell.querySelectorAll<HTMLElement>(CONTROL)].filter((control) => !control.matches("[aria-hidden='true']"));

const clamp = (value: number, max: number) => Math.min(max, Math.max(0, value));

/**
 * Makes a table one Tab stop whose cells the arrow keys walk. A cell with one control hands it the focus; in a cell
 * with several, Enter goes in, Tab walks them and Escape comes back. While `enabled` is false the table keeps its own
 * Tab order.
 */
export function useTableGrid(
  ref: RefObject<HTMLTableElement | null>,
  enabled: boolean,
  /** Shift+Left and Shift+Right on a header, by its position in the row. */
  onNudge: (header: number, direction: -1 | 1) => void,
): void {
  // The element, not its position: React keeps a row's element when rows reorder, so the stop travels with its row.
  const current = useRef<{ cell: HTMLTableCellElement; row: number; column: number } | null>(null);
  const focused = useRef(false);
  const nudge = useRef(onNudge);

  /** Leaves one stop: the current cell, its only control, or all its controls once the user is inside. */
  function placeStop(table: HTMLTableElement) {
    for (const cell of cellsOf(table)) {
      const controls = controlsOf(cell);
      const active = cell === current.current?.cell;
      const single = controls.length === 1;
      const inside = active && !single && controls.some((control) => control === document.activeElement);
      if (single) {
        cell.removeAttribute("tabindex");
      } else {
        cell.tabIndex = active && !inside ? 0 : -1;
      }
      for (const control of controls) {
        control.tabIndex = active && (single || inside) ? 0 : -1;
      }
    }
  }

  function setCurrent(cell: HTMLTableCellElement) {
    const row = cell.closest("tr");
    current.current = { cell, row: row?.rowIndex ?? 0, column: cell.cellIndex };
  }

  function focusCell(table: HTMLTableElement, row: number, column: number) {
    const cells = table.rows[clamp(row, table.rows.length - 1)]?.cells;
    const cell = cells?.[clamp(column, cells.length - 1)];
    if (!cell) {
      return;
    }
    setCurrent(cell);
    placeStop(table);
    const [only, second] = controlsOf(cell);
    (only && !second ? only : cell).focus({ preventScroll: true });
    cell.scrollIntoView({ block: "nearest", inline: "nearest" });
  }

  // After every commit: rows, columns and controls may have changed.
  useLayoutEffect(() => {
    nudge.current = onNudge;
    const table = ref.current;
    if (!table || !enabled) {
      return;
    }
    const last = current.current;
    if (last && table.contains(last.cell)) {
      setCurrent(last.cell);
    } else if (last && focused.current) {
      // The focused row left: carry on from the one that took its place.
      focusCell(table, Math.max(last.row, 1), last.column);
      return;
    } else {
      const first = table.tBodies[0]?.rows[0]?.cells[0];
      if (first) {
        setCurrent(first);
      }
    }
    placeStop(table);
  });

  useEffect(() => {
    const table = ref.current;
    if (!table || !enabled) {
      return;
    }
    const listeners = new AbortController();
    const { signal } = listeners;

    table.addEventListener(
      "focusin",
      (event) => {
        const cell = (event.target as Element).closest<HTMLTableCellElement>("td, th");
        if (cell) {
          focused.current = true;
          setCurrent(cell);
          placeStop(table);
        }
      },
      { signal },
    );
    table.addEventListener(
      "focusout",
      (event) => {
        if (table.contains(event.relatedTarget as Node | null)) {
          return;
        }
        // Deferred past a React commit: when it removes the focused row, the effect above still has to know.
        queueMicrotask(() => {
          if (!table.contains(document.activeElement)) {
            focused.current = false;
            placeStop(table);
          }
        });
      },
      { signal },
    );
    // Native, not React's: a dialog opened from a cell is a portal, and React would bubble its keys up to here.
    table.addEventListener(
      "keydown",
      (event) => {
        const { target, key } = event;
        const cell = (target as Element).closest<HTMLTableCellElement>("td, th");
        if (!cell || event.defaultPrevented || event.altKey) {
          return;
        }
        const row = cell.closest("tr")?.rowIndex ?? 0;
        const column = cell.cellIndex;
        const controls = controlsOf(cell);
        if (controls.length > 1 && target !== cell) {
          if (key === "Escape") {
            event.preventDefault();
            focusCell(table, row, column);
          }
          return;
        }
        if (event.shiftKey) {
          if (cell.tagName === "TH" && (key === "ArrowLeft" || key === "ArrowRight")) {
            event.preventDefault();
            nudge.current(column, key === "ArrowLeft" ? -1 : 1);
          }
          return;
        }
        if (key === "Enter" && target === cell && controls[0]) {
          event.preventDefault();
          controls[0].focus();
          return;
        }
        const corner = event.ctrlKey || event.metaKey;
        const end = Number.MAX_SAFE_INTEGER;
        const moves: Record<string, [number, number]> = corner
          ? { Home: [0, 0], End: [end, end] }
          : {
              ArrowUp: [row - 1, column],
              ArrowDown: [row + 1, column],
              ArrowLeft: [row, column - 1],
              ArrowRight: [row, column + 1],
              Home: [row, 0],
              End: [row, end],
              PageUp: [row - PAGE_ROWS, column],
              PageDown: [row + PAGE_ROWS, column],
            };
        const move = moves[key];
        if (move) {
          event.preventDefault();
          // React listens at the root: a menu button in the cell would open on the same arrow.
          event.stopPropagation();
          focusCell(table, ...move);
        }
      },
      { signal },
    );
    return () => {
      listeners.abort();
      for (const cell of cellsOf(table)) {
        for (const element of [cell, ...controlsOf(cell)]) {
          element.removeAttribute("tabindex");
        }
      }
    };
    // `focusCell` and `placeStop` only read refs.
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, ref]);
}
