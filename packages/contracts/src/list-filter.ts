// The list-filter wire of the API's list routes: `?field=operator:v1|v2`. Web filters loaded rows
// with it and the mock filters its store with it, so both read the query the same way.

export const listFilterOperators = [
  "is",
  "is_not",
  "is_any_of",
  "is_not_any_of",
  "contains",
  "not_contains",
  "starts_with",
  "ends_with",
  "equals",
  "greater_than",
  "less_than",
  "empty",
  "not_empty",
  "has_any_of",
  "has_all_of",
  "has_none_of",
] as const;

export type ListFilterOperator = (typeof listFilterOperators)[number];

export type ListFilter = {
  field: string;
  operator: ListFilterOperator;
  values: string[];
};

const operators = new Set<string>(listFilterOperators);
const valueless = new Set<string>(["empty", "not_empty"]);
const sets = new Set<string>(["is_any_of", "is_not_any_of", "has_any_of", "has_all_of", "has_none_of"]);

/**
 * `operator:value1|value2`. A bare value is `is:<value>`, and so is a token with an unknown
 * operator. An operator that needs one value and has none is dropped.
 */
export function parseListFilterValue(raw: string): { operator: ListFilterOperator; values: string[] } | null {
  if (!raw) return null;
  const idx = raw.indexOf(":");
  const operator = raw.slice(0, idx);
  if (idx === -1 || !operators.has(operator)) return { operator: "is", values: [raw] };
  const values = raw
    .slice(idx + 1)
    .split("|")
    .filter((value) => value.length > 0);
  if (!values.length && !valueless.has(operator) && !sets.has(operator)) return null;
  return { operator: operator as ListFilterOperator, values };
}

function parseEntries(entries: Iterable<[string, string | undefined]>): ListFilter[] {
  const out: ListFilter[] = [];
  for (const [field, raw] of entries) {
    const parsed = raw ? parseListFilterValue(raw) : null;
    if (parsed) out.push({ field, ...parsed });
  }
  return out;
}

/** The filters of a parsed query, one per field. */
export function parseListFilters(query: Record<string, string | undefined>): ListFilter[] {
  return parseEntries(Object.entries(query));
}

/** Every `field=operator:values` of a query string. */
export function parseListQuery(queryString: string): ListFilter[] {
  return parseEntries(new URLSearchParams(queryString));
}

/** Whether a row passes every filter. `get` returns the row's text for a field, or undefined to ignore it. */
export function matchesListFilters(get: (field: string) => string | undefined, filters: ListFilter[]): boolean {
  return filters.every((filter) => {
    const value = get(filter.field);
    return value === undefined || matchCell(value, filter);
  });
}

/**
 * Whether a row passes every filter of a query string. `get` returns the row's text for a field, a list
 * for a multi-valued field (matched with `has_any_of`, `has_all_of`, `has_none_of`), or undefined to ignore it.
 */
export function matchesListQuery(
  get: (field: string) => string | readonly string[] | undefined,
  queryString: string,
): boolean {
  return parseListQuery(queryString).every((filter) => {
    const value = get(filter.field);
    if (value === undefined) return true;
    return typeof value === "string" ? matchCell(value, filter) : matchList(value, filter);
  });
}

/** A boolean filter reduced to the bare `true`/`false` the API takes, or undefined when it doesn't narrow. */
export function listQueryBoolean(queryString: string, field: string): boolean | undefined {
  const filter = parseListQuery(queryString).find((candidate) => candidate.field === field);
  if (!filter) return undefined;
  const passing = ["true", "false"].filter((value) => matchCell(value, filter));
  return passing.length === 1 ? passing[0] === "true" : undefined;
}

function matchList(values: readonly string[], filter: ListFilter): boolean {
  const have = new Set(values.map((value) => value.toLowerCase()));
  const needles = filter.values.map((needle) => needle.toLowerCase());
  switch (filter.operator) {
    case "is":
    case "is_any_of":
    case "has_any_of":
      return needles.some((needle) => have.has(needle));
    case "has_all_of":
      return needles.every((needle) => have.has(needle));
    case "is_not_any_of":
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

function matchCell(value: string, filter: ListFilter): boolean {
  const cell = value.toLowerCase();
  const needles = filter.values.map((needle) => needle.toLowerCase());
  const first = needles[0] ?? "";
  switch (filter.operator) {
    case "is":
    case "equals":
      return cell === first;
    case "is_not":
      return cell !== first;
    case "is_any_of":
      return needles.includes(cell);
    case "is_not_any_of":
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
    case "greater_than":
      return Number(value) > Number(filter.values[0]);
    case "less_than":
      return Number(value) < Number(filter.values[0]);
    // A set operator on a single-valued field doesn't narrow it.
    default:
      return true;
  }
}
