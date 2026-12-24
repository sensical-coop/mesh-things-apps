import { useEffect, useState } from "react";
import type { ReactElement, RefObject } from "react";
import { createPortal } from "react-dom";

const HOVER_DELAY = 500;

/** The text a cell cuts, if it cuts any: the cell's own, or that of the element inside that truncates. */
function cutText(cell: Element): string {
  // A header is always wider than its box: the resize handle hangs over the edge.
  const own = cell.tagName === "TD" ? [cell] : [];
  const cut = [...own, ...cell.querySelectorAll(".truncate")].find((part) => part.scrollWidth > part.clientWidth + 1);
  return cut?.textContent.trim() ?? "";
}

/** The cell under the pointer. A row's stretched link covers its other cells, so the target can't tell. */
function cellAt(event: PointerEvent): HTMLTableCellElement | undefined {
  const row = (event.target as Element).closest("tr");
  const under = [...(row?.cells ?? [])].filter((cell) => {
    const { left, right } = cell.getBoundingClientRect();
    return event.clientX >= left && event.clientX < right;
  });
  // The last one: the pinned column covers those scrolled under it.
  return under.at(-1);
}

/** Shows a truncated cell's whole text on hover and on focus. Screen readers get it from the cell itself. */
export function DataTableTip({ tableRef }: { tableRef: RefObject<HTMLTableElement | null> }): ReactElement | null {
  const [tip, setTip] = useState<{ text: string; x: number; y: number } | null>(null);

  // react-doctor-disable-next-line react-doctor/effect-needs-cleanup -- false positive: the cleanup clears the pending timer and frame.
  useEffect(() => {
    const table = tableRef.current;
    if (!table) {
      return;
    }
    const listeners = new AbortController();
    const { signal } = listeners;
    let hovered: Element | undefined;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let frame = 0;
    const show = (cell: Element) => {
      const text = cutText(cell);
      const { left, top } = cell.getBoundingClientRect();
      setTip(text ? { text, x: left, y: top } : null);
    };
    const hide = () => {
      clearTimeout(timer);
      cancelAnimationFrame(frame);
      hovered = undefined;
      setTip(null);
    };
    table.addEventListener(
      "pointermove",
      (event) => {
        const cell = cellAt(event);
        if (cell !== hovered) {
          hide();
          hovered = cell;
          if (cell) {
            timer = setTimeout(() => show(cell), HOVER_DELAY);
          }
        }
      },
      { signal, passive: true },
    );
    table.addEventListener(
      "focusin",
      (event) => {
        const cell = (event.target as Element).closest("td, th");
        if (cell) {
          clearTimeout(timer);
          // After the scroll that brought the cell into view, which would hide it.
          frame = requestAnimationFrame(() => show(cell));
        }
      },
      { signal },
    );
    table.addEventListener("focusout", hide, { signal });
    table.addEventListener("keydown", (event) => event.key === "Escape" && hide(), { signal });
    table.addEventListener("pointerleave", hide, { signal });
    globalThis.addEventListener("scroll", hide, { signal, passive: true, capture: true });
    return () => {
      clearTimeout(timer);
      cancelAnimationFrame(frame);
      listeners.abort();
    };
  }, [tableRef]);

  return tip
    ? createPortal(
        <div
          aria-hidden
          className="pointer-events-none fixed top-(--tip-y) left-[min(var(--tip-x),calc(100vw-25rem))] z-dropdown w-max max-w-96 -translate-y-full rounded-md bg-ink px-3 py-1.5 text-caption-1-regular wrap-anywhere text-background-full"
          style={{ "--tip-x": `${tip.x}px`, "--tip-y": `${tip.y}px` }}
        >
          {tip.text}
        </div>,
        document.body,
      )
    : null;
}
