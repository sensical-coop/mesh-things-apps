export function isOneOf<const T extends string>(options: ReadonlyArray<T>, value: unknown): value is T {
  return (options as ReadonlyArray<unknown>).includes(value);
}
