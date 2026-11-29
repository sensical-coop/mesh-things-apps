/** The valid range is set or cleared as a pair. */
export function validRangeIsPair(validMin: number | null, validMax: number | null): boolean {
  return (validMin === null) === (validMax === null);
}
