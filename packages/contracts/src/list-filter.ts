// The list-filter wire of the API's list routes: `?field=operator:v1|v2`. Web filters loaded rows
// with it and the API filters server-side, so both read the query the same way.

const listFilterOperators = [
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

type ListFilterOperator = (typeof listFilterOperators)[number];

export type ListFilter = {
  field: string;
  operator: ListFilterOperator;
  values: Array<string>;
};

const operators = new Set<string>(listFilterOperators);
/** Operators that take no value. */
export const valuelessOperators: ReadonlySet<string> = new Set(["empty", "not_empty"]);
/** Operators that take a list of values. */
export const setOperators: ReadonlySet<string> = new Set([
  "is_any_of",
  "is_not_any_of",
  "has_any_of",
  "has_all_of",
  "has_none_of",
]);

/**
 * `operator:value1|value2`. A bare value is `is:<value>`, and so is a token with an unknown
 * operator. An operator that needs one value and has none is dropped.
 */
function parseListFilterValue(raw: string): { operator: ListFilterOperator; values: Array<string> } | null {
  if (!raw) {
    return null;
  }
  const idx = raw.indexOf(":");
  const operator = raw.slice(0, idx);
  if (idx === -1 || !operators.has(operator)) {
    return { operator: "is", values: [raw] };
  }
  const values = raw
    .slice(idx + 1)
    .split("|")
    .filter((value) => value.length > 0);
  if (!values.length && !valuelessOperators.has(operator) && !setOperators.has(operator)) {
    return null;
  }
  return { operator: operator as ListFilterOperator, values };
}

/** The inverse of `parseListFilterValue`: `operator:value1|value2`. */
export function formatListFilterValue(filter: { operator: string; values: ReadonlyArray<string> }): string {
  return `${filter.operator}:${filter.values.join("|")}`;
}

/** Every `field=operator:values` of a query string. */
export function parseListQuery(queryString: string): Array<ListFilter> {
  const out: Array<ListFilter> = [];
  for (const [field, raw] of new URLSearchParams(queryString)) {
    const parsed = parseListFilterValue(raw);
    if (parsed) {
      out.push({ field, ...parsed });
    }
  }
  return out;
}

/**
 * Whether a row passes every filter of a query string. `get` returns the row's text for a field, a list
 * for a multi-valued field (matched with `has_any_of`, `has_all_of`, `has_none_of`), or undefined to ignore it.
 */
export function matchesListQuery(
  get: (field: string) => string | ReadonlyArray<string> | undefined,
  queryString: string,
): boolean {
  return parseListQuery(queryString).every((filter) => {
    const value = get(filter.field);
    if (value === undefined) {
      return true;
    }
    return typeof value === "string" ? matchCell(value, filter) : matchList(value, filter);
  });
}

/** A boolean filter reduced to the bare `true`/`false` the API takes, or undefined when it doesn't narrow. */
export function listQueryBoolean(queryString: string, field: string): boolean | undefined {
  const filter = parseListQuery(queryString).find((candidate) => candidate.field === field);
  if (!filter) {
    return undefined;
  }
  const passing = ["true", "false"].filter((value) => matchCell(value, filter));
  return passing.length === 1 ? passing[0] === "true" : undefined;
}

function matchList(values: ReadonlyArray<string>, filter: ListFilter): boolean {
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
