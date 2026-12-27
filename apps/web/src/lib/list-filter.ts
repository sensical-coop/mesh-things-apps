/** One condition of a list's filters: a field must pass `operator` against `values`. */
export type ListFilter = {
  field: string;
  operator: string;
  values: Array<string>;
};

/** Whether a row passes every filter. `get` reads a field: one value, or many for a multi-valued one. */
export function matchesFilters(
  get: (field: string) => string | ReadonlyArray<string> | undefined,
  filters: ReadonlyArray<ListFilter>,
): boolean {
  return filters.every((filter) => {
    const value = get(filter.field);
    // A field this list doesn't have narrows nothing.
    if (value === undefined) {
      return true;
    }
    return typeof value === "string" ? matchCell(value, filter) : matchList(value, filter);
  });
}

/** A yes/no filter reduced to the boolean the API takes, or undefined when it doesn't narrow. */
export function booleanFilter(filter: ListFilter): boolean | undefined {
  const passing = ["true", "false"].filter((value) => matchCell(value, filter));
  return passing.length === 1 ? passing[0] === "true" : undefined;
}

function matchList(values: ReadonlyArray<string>, { operator, values: wanted }: ListFilter): boolean {
  const have = new Set(values.map((value) => value.toLowerCase()));
  const needles = wanted.map((needle) => needle.toLowerCase());
  switch (operator) {
    case "has_any_of":
      return needles.some((needle) => have.has(needle));
    case "has_all_of":
      return needles.every((needle) => have.has(needle));
    case "has_none_of":
      return !needles.some((needle) => have.has(needle));
    case "empty":
      return have.size === 0;
    case "not_empty":
      return have.size > 0;
    default:
      return true;
  }
}

function matchCell(value: string, { operator, values: wanted }: ListFilter): boolean {
  const cell = value.toLowerCase();
  const needles = wanted.map((needle) => needle.toLowerCase());
  const first = needles[0] ?? "";
  switch (operator) {
    case "is":
      return cell === first;
    case "is_not":
      return cell !== first;
    case "is_any_of":
      return needles.includes(cell);
    case "is_none_of":
      return !needles.includes(cell);
    case "contains":
      return cell.includes(first);
    case "not_contains":
      return !cell.includes(first);
    case "starts_with":
      return cell.startsWith(first);
    case "ends_with":
      return cell.endsWith(first);
    case "empty":
      return value.length === 0;
    case "not_empty":
      return value.length > 0;
    // A set operator on a single-valued field doesn't narrow it.
    default:
      return true;
  }
}
