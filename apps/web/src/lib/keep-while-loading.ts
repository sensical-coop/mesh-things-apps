type Key = ReadonlyArray<unknown>;

/**
 * `placeholderData` that keeps the figures on screen while the same resource loads for another range,
 * and never shows one device's or mesh's figures for another: generated keys start with the resource's path.
 */
export function keepWhileLoading<T>(queryKey: Key) {
  return (previous: T | undefined, query: { queryKey: Key } | undefined): T | undefined =>
    query?.queryKey[0] === queryKey[0] ? previous : undefined;
}
