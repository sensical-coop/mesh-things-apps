import {
  createFilterQuery,
  createFilterRule,
  flattenFilterConditions,
} from "@mtt/ui/vendor/reui/filters/filters-query";
import type { FilterQuery } from "@mtt/ui/vendor/reui/filters/filters-types";
import { createParser } from "nuqs";
import type { ListFilter } from "@/lib/list-filter";

const VALUELESS_OPERATORS = new Set(["empty", "not_empty"]);
const SET_OPERATORS = new Set(["is_any_of", "is_none_of", "has_any_of", "has_all_of", "has_none_of"]);

/** What a filter's URL key holds: `operator:value1|value2`. */
export type UrlFilter = Omit<ListFilter, "field">;

function isActive({ operator, values }: UrlFilter): boolean {
  return VALUELESS_OPERATORS.has(operator) || values.length > 0;
}

export function formatUrlFilter({ operator, values }: UrlFilter): string {
  return `${operator}:${values.join("|")}`;
}

export const parseAsUrlFilter = createParser({
  parse(raw) {
    const idx = raw.indexOf(":");
    if (idx === -1) {
      return null;
    }
    const values = raw
      .slice(idx + 1)
      .split("|")
      .filter((value) => value.length > 0);
    const filter: UrlFilter = { operator: raw.slice(0, idx), values };
    return isActive(filter) ? filter : null;
  },
  serialize: formatUrlFilter,
});

/** The conditions of a query that narrow something; a filter just added has no value yet. */
export function activeFilters(query: FilterQuery): Array<ListFilter> {
  return flattenFilterConditions(query)
    .map(({ field, operator, values }) => ({
      field,
      operator,
      values: values
        .filter((value) => value != null)
        .map(String)
        .filter((value) => value.trim() !== ""),
    }))
    .filter(isActive);
}

/** The query of `filters`, as the filter bar shows it. */
export function filterQuery(filters: ReadonlyArray<ListFilter>): FilterQuery {
  return createFilterQuery(
    filters.map(({ field, operator, values }) =>
      createFilterRule({
        id: `url-${field}`,
        path: [field],
        operator,
        value: VALUELESS_OPERATORS.has(operator)
          ? undefined
          : SET_OPERATORS.has(operator) || values.length > 1
            ? values
            : values[0],
      }),
    ),
  );
}
