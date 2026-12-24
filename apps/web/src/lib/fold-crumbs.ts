/**
 * How many crumbs to fold so the rest fits in `space`. They go one at a time: the second one, then the
 * next ones down, the root last. The parent and the current page never do. `more` is the width of the "…".
 */
export function foldCrumbs(widths: Array<number>, space: number, more: number): number {
  const most = widths.length - 2;
  let total = widths.reduce((sum, width) => sum + width, 0);
  let folded = 0;
  while (total > space && folded < most) {
    total += folded === 0 ? more : 0;
    folded += 1;
    total -= widths[folded === most ? 0 : folded]!;
  }
  return folded;
}

/** Whether the crumb at `index` is among the `folded` ones of a trail of `count`. */
export function isFolded(index: number, folded: number, count: number): boolean {
  return index === 0 ? folded > 0 && folded === count - 2 : index <= folded && index < count - 2;
}
