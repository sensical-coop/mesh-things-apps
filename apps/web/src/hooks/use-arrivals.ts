import { useEffect, useRef } from "react";

/**
 * Calls back with the rows a refetch brought that the list's previous read did not have.
 * Each list's first read is only the baseline, so nothing arrives when a page opens.
 * The arguments can be built inline: comparing them is cheap.
 */
export function useArrivals<T>(
  lists: Record<string, ReadonlyArray<T> | undefined>,
  keyOf: (row: T) => string,
  onArrive: (rows: Array<T>) => void,
): void {
  const seen = useRef(new Map<string, Set<string>>());
  useEffect(() => {
    const arrived: Array<T> = [];
    for (const [name, rows] of Object.entries(lists)) {
      if (!rows) {
        continue;
      }
      const before = seen.current.get(name);
      if (before) {
        arrived.push(...rows.filter((row) => !before.has(keyOf(row))));
      }
      seen.current.set(name, new Set(rows.map(keyOf)));
    }
    if (arrived.length > 0) {
      onArrive(arrived);
    }
  }, [lists, keyOf, onArrive]);
}
