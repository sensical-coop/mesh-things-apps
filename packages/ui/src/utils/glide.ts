// The row motion of the table-behaviors skill (github.com/batuhankarasakal/Skills), for rows React renders.
const MOVE = { duration: 280, easing: "cubic-bezier(.65,0,.25,1)" };
const ARRIVE = { duration: 200, delay: 84, easing: "cubic-bezier(.2,0,0,1)", fill: "backwards" } as const;

/** Runs `change`, which must commit synchronously, then slides each row from where it stood to its new place. */
export function glide(table: HTMLTableElement, change: () => void): void {
  const rows = () => [...(table.tBodies[0]?.rows ?? [])];
  const before = new Map(rows().map((row) => [row, row.getBoundingClientRect().top]));
  for (const row of before.keys()) {
    // A glide still running would skew where the row is measured next.
    for (const animation of row.getAnimations()) {
      animation.cancel();
    }
  }
  change();
  if (globalThis.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    return;
  }
  const moves = rows().map((row) => ({ row, from: before.get(row), to: row.getBoundingClientRect().top }));
  for (const { row, from, to } of moves) {
    if (from === undefined) {
      row.animate([{ opacity: 0 }, { opacity: 1 }], ARRIVE);
    } else if (Math.abs(from - to) >= 1) {
      row.animate([{ transform: `translateY(${from - to}px)` }, { transform: "none" }], MOVE);
    }
  }
}
