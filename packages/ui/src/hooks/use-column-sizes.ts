import { useState } from "react";
import type { PointerEvent } from "react";

export const MIN_COLUMN = 64;
export const MAX_COLUMN = 640;

/** Pixels by column id, holding only the columns the user resized. */
type ColumnSizes = Record<string, number>;

const clampSize = (size: number) => Math.round(Math.min(MAX_COLUMN, Math.max(MIN_COLUMN, size)));

function readSizes(key: string): ColumnSizes {
  try {
    const stored: unknown = JSON.parse(localStorage.getItem(key) ?? "{}");
    return Object.fromEntries(
      Object.entries(stored ?? {}).filter((entry): entry is [string, number] => Number.isFinite(entry[1])),
    );
  } catch {
    // Private mode, or a value this code didn't write.
    return {};
  }
}

/** A table's column widths, kept in this browser under `id`. */
export function useColumnSizes(id: string) {
  const key = `table-widths:${id}`;
  const [sizes, setSizes] = useState(() => readSizes(key));

  /** Saves one column's width; `null` goes back to the declared one. Returns the width it kept. */
  function resize(column: string, size: number | null): number | null {
    const kept = size === null ? null : clampSize(size);
    // Merged into what is stored: tables that share an id each hold their own copy.
    const next = Object.fromEntries(Object.entries(readSizes(key)).filter(([other]) => other !== column));
    if (kept !== null) {
      next[column] = kept;
    }
    setSizes(next);
    try {
      localStorage.setItem(key, JSON.stringify(next));
    } catch {
      /* private mode */
    }
    return kept;
  }

  /** Follows the pointer from a header's handle. Writes the DOM while it moves, and commits once on release. */
  function startResize(event: PointerEvent<HTMLElement>, column: string, from: number): void {
    const handle: HTMLElement = event.currentTarget;
    const table = handle.closest("table");
    const index = handle.closest("th")?.cellIndex ?? -1;
    const col = table?.querySelectorAll("col")[index];
    if (event.button !== 0 || !table || !col) {
      return;
    }
    const startX = event.clientX;
    const startMin = Number.parseFloat(table.style.getPropertyValue("--table-min"));
    const listeners = new AbortController();
    const { signal } = listeners;
    let size = from;
    const show = (next: number) => {
      size = next;
      col.style.setProperty("--col", `${next}px`);
      table.style.setProperty("--table-min", `${startMin + next - from}px`);
    };
    const cancel = () => {
      listeners.abort();
      show(from);
    };
    handle.setPointerCapture(event.pointerId);
    handle.addEventListener("pointermove", (move) => show(clampSize(from + move.clientX - startX)), { signal });
    handle.addEventListener(
      "pointerup",
      () => {
        listeners.abort();
        if (size !== from) {
          resize(column, size);
        }
      },
      { signal },
    );
    // Also fires when the pointer is cancelled, and when a refresh drops the column.
    handle.addEventListener("lostpointercapture", cancel, { signal });
    globalThis.addEventListener("keydown", (press) => press.key === "Escape" && cancel(), { signal });
  }

  return { sizes, resize, startResize };
}
